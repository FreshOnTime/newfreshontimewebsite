import { indexes } from "../lib/marketImport";
type Provider = keyof typeof indexes;
// Candidate links only. No document is downloaded, saved or published.
export function candidates(provider: Provider, html: string) {
  const base = new URL(indexes[provider]),
    urls = new Set<string>();
  for (const m of html.matchAll(/<a\s[^>]*?\bhref\s*=\s*["']([^"']+)["']/gi)) {
    try {
      const url = new URL(m[1].replace(/&amp;/g, "&"), base);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.port ||
        url.hostname.replace(/^www\./, "") !==
          base.hostname.replace(/^www\./, "")
      )
        continue;
      if (!/\.(pdf|xlsx?|csv)$/i.test(url.pathname)) continue;
      url.hash = "";
      urls.add(url.href);
    } catch {
      continue;
    }
  }
  return [...urls];
}
export async function discover(provider: Provider, get: typeof fetch = fetch) {
  const response = await get(indexes[provider], {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("text/html")
  )
    throw Error("Unexpected provider response " + response.status);
  const links = candidates(provider, await response.text());
  if (!links.length)
    throw Error(
      "No document links detected. Inspect source index for navigation or format changes.",
    );
  return {
    provider,
    index: indexes[provider],
    checked: new Date().toISOString(),
    links,
  };
}
if (require.main === module) {
  const provider = process.argv[2] as Provider;
  if (
    !Object.prototype.hasOwnProperty.call(indexes, provider) ||
    process.env.PRICE_INDEX_ACCESS_APPROVED !== "yes"
  )
    throw Error(
      "Specify CBSL, HARTI or DCS and confirm index access rights first.",
    );
  discover(provider)
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
