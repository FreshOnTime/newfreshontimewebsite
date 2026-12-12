/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  checkSeo,
  sitemapUrls,
  inspectHtml,
} = require("./check-seo-indexing.cjs");
test("parses unique sitemap URLs", () =>
  assert.deepEqual(
    sitemapUrls(
      "<urlset><url><loc>https://example.com/a</loc></url><url><loc>https://example.com/a</loc></url></urlset>",
    ),
    ["https://example.com/a"],
  ));
test("detects noindex, wrong canonical and error HTML", () =>
  assert.deepEqual(
    inspectHtml(
      '<link href="https://example.com/other" rel="canonical"><meta name="robots" content="noindex"><h1>Something slipped.</h1>',
      new Headers(),
      "https://example.com/a",
    ),
    [
      "missing title",
      "missing description",
      "noindex",
      "canonical mismatch",
      "error page returned HTML",
    ],
  ));
test("reports redirects and 5xx without following them", async () => {
  const r = await checkSeo("https://example.com", async (url, opts) => {
    assert.equal(opts.redirect, "manual");
    return url.endsWith("/sitemap.xml")
      ? new Response(
          "<loc>https://example.com/a</loc><loc>https://example.com/b</loc>",
        )
      : new Response("", { status: url.endsWith("/a") ? 308 : 503 });
  });
  assert.deepEqual(
    r.failures.map((x) => x.status),
    [308, 503],
  );
});
test("reports broken destinations, redirect chains, malformed JSON-LD and missing inbound links", async () => {
  const root = "https://example.org";
  const report = await checkSeo(root, async (url) => {
    const path = new URL(url).pathname;
    if (path === "/sitemap.xml")
      return new Response(
        ["/a", "/b", "/c", "/d"]
          .map((p) => "<loc>" + root + p + "</loc>")
          .join(""),
      );
    if (path === "/b") return new Response("", { status: 404 });
    if (path !== "/a")
      return new Response("", {
        status: 308,
        headers: { location: path === "/c" ? "/d" : "/a" },
      });
    return new Response(
      '<a href="/b">Broken</a><script type="application/ld+json">{</script>',
    );
  });
  assert.deepEqual(report.brokenLinks, [{ path: "/b", from: ["/a"] }]);
  assert.deepEqual(report.redirectChains, [["/c", "/d", "/a"]]);
  assert.deepEqual(report.orphanCandidates, ["/a"]);
  assert(report.failures[0].issues.includes("malformed JSON-LD"));
});
