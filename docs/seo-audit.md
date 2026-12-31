# SEO audit

Checked 24 December 2026. Production checks were read-only. Earlier SEO work is recorded in `seo/`, and this audit builds on it.

## Production

| Check | Result |
| --- | --- |
| `npm run check:seo -- https://www.freshpick.lk 200` | 188 of 188 sitemap pages return 200, with no canonical, metadata or index problems reported |
| `npm run check:http -- https://www.freshpick.lk` | Ready: redirects, private pages and public pages respond as expected |
| Host | HTTP and the apex domain redirect permanently to `https://www.freshpick.lk` |
| Unknown pages and businesses | 404 |

No technical blocker to indexing was found.

## Changes

- **Product prices.** Product markup now includes an `Offer` with the business's published price in LKR. Items without a price have no offer. Stock and ratings are never stated, because FreshPick does not know them.
- **Services.** Service-only businesses now list their services in their business markup, matching the visible page.
- **Sorted results.** Sorted directory pages are `noindex, follow`, like other filtered views, so sorting does not create duplicate pages.
- **Headings.** Each audited page has one `h1`, and nested `main` landmarks were removed.

## Kept on purpose

- Redirects from the old shop pages, canonical addresses, private-page rules in `robots.txt`, and `noindex` on search results.
- `/requests` stays blocked in `robots.txt`. It is a form, not search content.
- Businesses are marked up as `Organization`, not `LocalBusiness`. That type needs a street address, and FreshPick usually holds only a town.

## Local and AI search

Town pages, categories, guides, source links, RSS and `llms.txt` already exist. Search and answer crawlers are allowed on public pages. Town pages such as `/explore/coffee-cafes/kandy` are generated from live listings (added 31 December 2026, `lib/townPages.ts`). A town is indexed, linked and put in the sitemap only with three or more real listings in that category. With one or two it is `noindex, follow`, and with none it is a 404. Do not lower that number to create more pages: add businesses instead.

Ended events stay online, marked as past, but leave the sitemap.

## Not measured

- **Search Console and Google Analytics:** no access. Rankings, clicks and indexed pages are unknown.
- **Visibility in AI answers:** not measured. `seo/geo-audit.md` describes the manual process.
- **Google's Rich Results Test:** not run on the new markup. The JSON is covered by unit tests, but Google's own check should be run after release.
- **Core Web Vitals from real visitors:** need Search Console or the Chrome UX Report.

## Next

1. After release, run the Rich Results Test on one priced product and one service business.
2. Use Search Console to find pages with impressions and few clicks, then improve those titles first.
3. More complete business profiles will help more than further markup: descriptions, towns, photos and prices.
