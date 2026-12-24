# Performance report

Measured 25 December 2026 on a local production build with fixture data. "Before" is `main` at `1d5bf8d0` on the same machine and database. These are lab results, not real visitors.

## Lighthouse

| Page | Mobile performance | Desktop performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- | --- |
| Home | 90 → **88** | 100 → 100 | 100 → 100 | 96 → 100 | 100 → 100 |
| Discover | 89 → 90 | 100 → 100 | 100 → 100 | 96 → 100 | 100 → 100 |
| Business | 90 → **89** | 100 → 100 | 100 → 100 | 96 → 100 | 100 → 100 |
| Product | 91 → 92 | 100 → 100 | 100 → 100 | 96 → 100 | 100 → 100 |

Mobile is the median of three runs. Desktop "after" is one run per page. The final homepage build was measured again on mobile (87, 88, 88); the other mobile pages were measured just before the last change, which affects only the homepage image.

**Two targets are missed on mobile.** Home and Business are just under 90, and Lighthouse estimates the largest paint at 3.4 to 3.8 seconds against a target of 2.5. The homepage estimate is about 0.3 seconds worse than before.

## Largest paint with a slowed connection

Lighthouse estimates mobile timings from a fast load. This second test really slows the browser: 150 ms latency, 1.4 Mbps and a CPU four times slower. Median of three loads, alternating builds.

| Page | Before | After | Layout shift |
| --- | --- | --- | --- |
| Home | 2.12 s | 1.90 s | 0.036 → 0 |
| Discover | 1.32 s | 1.19 s | 0 → 0 |
| Business | 3.00 s | 2.06 s | 0.001 → 0 |
| Product | 1.24 s | 1.22 s | 0 → 0 |

The two methods disagree on the homepage. Real visitor data after release should decide which is right.

**INP is not measured.** It needs real visitors. Total blocking time, the lab stand-in, was at most 11 ms.

## Changes

- The business cover and main product photo load straight away with high priority. They were lazy-loaded.
- The homepage photo has high priority and is 16% smaller.
- The heading font is requested with the page, not after the stylesheets.
- Signed-out visitors no longer cause a 401 error on every page.

## What would help next

1. **Resize owner photos.** They are served at their original size, up to 4 MB. One 190 KB fixture photo was the largest download on the Business page. This needs a decision, because the code deliberately never fetches owner images through the server, and Vercel charges for image resizing.
2. **Merge the layered stylesheets.** Ten global files load on every page, about 70 KB compressed, and much of it is unused on any one page.
3. **Send less JavaScript.** About 280 KB compressed loads on the homepage. Most is React and Next.js.
