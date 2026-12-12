/* eslint-disable @typescript-eslint/no-require-imports -- read-only sitemap audit */
const { target } = require("./check-discovery-http.cjs");
const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
function sitemapUrls(xml) {
  return [
    ...new Set(
      [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) =>
        decode(m[1].trim()),
      ),
    ),
  ];
}
function attrs(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(
      (m) => [m[1].toLowerCase(), decode(m[2] ?? m[3] ?? m[4])],
    ),
  );
}
function inspectHtml(html, headers, expected) {
  const tags = [...html.matchAll(/<(?:link|meta)\b[^>]*>/gi)].map((m) =>
    attrs(m[0]),
  );
  const canonical = tags.find(
    (t) => t.rel?.toLowerCase() === "canonical",
  )?.href;
  const noindex =
    tags.some(
      (t) =>
        ["robots", "googlebot"].includes(t.name?.toLowerCase()) &&
        /\bnoindex\b/i.test(t.content || ""),
    ) || /\bnoindex\b/i.test(headers.get("x-robots-tag") || "");
  const issues = [];
  if (!/<title\b[^>]*>\s*[^<\s]/i.test(html)) issues.push("missing title");
  if (
    !tags.some(
      (t) => t.name?.toLowerCase() === "description" && t.content?.trim(),
    )
  )
    issues.push("missing description");
  if (tags.filter((t) => t.rel?.toLowerCase() === "canonical").length > 1)
    issues.push("multiple canonicals");
  for (const script of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (attrs(script[1]).type !== "application/ld+json") continue;
    try {
      const value = JSON.parse(script[2]);
      if (
        !value ||
        typeof value !== "object" ||
        (!Array.isArray(value) && !value["@context"])
      )
        issues.push("missing JSON-LD context");
    } catch {
      issues.push("malformed JSON-LD");
    }
  }
  if (noindex) issues.push("noindex");
  if (!canonical) issues.push("missing canonical");
  else {
    try {
      if (new URL(canonical, expected).href !== expected)
        issues.push("canonical mismatch");
    } catch {
      issues.push("invalid canonical");
    }
  }
  if (!/<h1(?:\s|>)/i.test(html)) issues.push("missing H1");
  if (
    /<h1[^>]*>\s*(?:Something slipped\.|A little off the food trail\.)/i.test(
      html,
    )
  )
    issues.push("error page returned HTML");
  return issues;
}
async function checkSeo(origin, request = fetch, max = 200) {
  origin = target(origin);
  const results = [],
    inbound = new Map(),
    redirects = new Map(),
    titles = new Map();
  const get = (path) =>
    request(origin + path, {
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
      headers: { "User-Agent": "FreshPickSeoReleaseCheck/1.0" },
    });
  const sitemap = await get("/sitemap.xml");
  if (!sitemap.ok) throw Error("Sitemap HTTP " + sitemap.status);
  const urls = sitemapUrls(await sitemap.text());
  if (!urls.length) throw Error("Empty sitemap");
  const local =
    new URL(origin).hostname === "localhost" ||
    new URL(origin).hostname === "127.0.0.1" ||
    new URL(origin).hostname === "[::1]";
  for (const url of urls.slice(0, max)) {
    let path = url;
    try {
      const u = new URL(url);
      if (
        u.username ||
        u.password ||
        u.search ||
        u.hash ||
        (!local && u.origin !== origin) ||
        (local &&
          u.origin !== origin &&
          u.origin !== "https://www.freshpick.lk")
      ) {
        results.push({
          url,
          status: null,
          issues: ["noncanonical sitemap URL"],
        });
        continue;
      }
      path = u.pathname;
      const r = await get(path);
      const html = r.status === 200 ? await r.text() : "";
      const issues =
        r.status !== 200
          ? ["HTTP " + r.status]
          : inspectHtml(html, r.headers, url);
      const title = html
        .match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1]
        ?.trim()
        .toLowerCase();
      if (title && titles.has(title))
        issues.push("duplicate title with " + titles.get(title));
      if (title) titles.set(title, path);
      const location = r.headers.get("location");
      if (location && r.status >= 300 && r.status < 400) {
        const dst = new URL(location, url);
        if (dst.origin === u.origin) redirects.set(path, dst.pathname);
      }
      for (const a of html.matchAll(/<a\b[^>]*>/gi)) {
        const href = attrs(a[0]).href;
        if (!href) continue;
        try {
          const dest = new URL(href, url);
          if (dest.origin !== u.origin || dest.pathname === path || dest.search)
            continue;
          if (!inbound.has(dest.pathname))
            inbound.set(dest.pathname, new Set());
          inbound.get(dest.pathname).add(path);
        } catch {
          issues.push("invalid link");
        }
      }
      results.push({ url, status: r.status, issues });
    } catch {
      results.push({ url, status: null, issues: ["request failed"] });
    }
  }
  // Only classify targets actually checked. Never follow arbitrary links from HTML.
  const orphanCandidates = [],
    brokenLinks = [],
    redirectChains = [];
  for (const row of results) {
    if (row.status === null) continue;
    const path = new URL(row.url).pathname;
    if (path !== "/" && row.status === 200 && !inbound.has(path))
      orphanCandidates.push(path);
    if (row.status >= 400 && inbound.has(path))
      brokenLinks.push({ path, from: [...inbound.get(path)] });
    const dest = redirects.get(path);
    if (dest && redirects.has(dest))
      redirectChains.push([path, dest, redirects.get(dest)]);
  }
  return {
    orphanCandidates,
    brokenLinks,
    redirectChains,
    total: urls.length,
    checked: results.length,
    remaining: Math.max(0, urls.length - results.length),
    failures: results.filter((r) => r.issues.length),
    results,
  };
}
module.exports = { checkSeo, sitemapUrls, inspectHtml };
if (require.main === module) {
  const max = Number(process.argv[3] || 200);
  if (!process.argv[2] || !Number.isInteger(max) || max < 1 || max > 1000) {
    console.error(
      "Usage: npm run check:seo -- https://www.freshpick.lk [max 1–1000]",
    );
    process.exitCode = 1;
  } else
    checkSeo(process.argv[2], fetch, max)
      .then((report) => {
        console.log(JSON.stringify(report, null, 2));
        if (report.failures.length || report.remaining) process.exitCode = 1;
      })
      .catch((e) => {
        console.error(e.message);
        process.exitCode = 1;
      });
}
