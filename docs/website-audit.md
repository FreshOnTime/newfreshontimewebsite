# FreshPick website audit

Audited 24 December 2026 against `main` at `1d5bf8d0`, using an isolated PostgreSQL database with fixture data. Production was checked with read-only requests only.

Severity: **P0** outage, data loss or exposure. **P1** broken or misleading core journey. **P2** noticeable quality, accessibility or consistency defect. **P3** polish. No P0 was found.

## What FreshPick is today

A directory of local businesses with direct enquiry by WhatsApp, phone or email. FreshPick takes no payment for listings. The earlier grocery-commerce routes (`/products`, `/checkout`, `/bags`, `/categories`, `/search`, `/meals`, `/b2b`, `/supply`) redirect to the directory on purpose, and tests protect those redirects.

## Coverage

169 route visits: 121 public, 31 admin and 17 member routes as customer and business owner, each checked at 320, 375, 390, 414, 768, 1024, 1280, 1440 and 1920px for horizontal overflow, clipped text, missing `h1`, console errors and failed requests.

| Area | Routes |
| --- | --- |
| Discovery | `/`, `/discover`, `/makers`, `/food-products`, `/eat-drink`, `/gifting`, `/explore/*`, `/fresh`, `/drops`, `/live`, `/locations/*`, `/trade` |
| Business | `/makers/[handle]`, `/menu`, `/items/[slug]`, `/stories/[slug]` |
| Editorial | `/stories`, `/blog`, `/guides`, `/food-atlas`, `/traditions`, `/ingredients`, `/food-prices`, `/seasonal`, `/experiences` |
| Accounts | `/auth/*`, `/join`, `/dashboard/*`, `/profile/*`, `/saved`, `/following`, `/food-passport`, `/requests` |
| Admin | `/admin/*` |
| Legal and help | `/about`, `/contact`, `/help-us`, `/privacy`, `/terms`, `/refund`, `/cookies`, `/editorial-policy` |

Production, read-only: the apex and HTTP both redirect permanently to `https://www.freshpick.lk`; unknown pages and businesses return 404; `robots.txt` and the 188-URL sitemap return 200.

## Findings

"PR 1" is this pull request (design system and public site). "PR 2" (marketplace workflows) and "PR 3" (SEO, performance and quality) follow it.

| # | Sev | Finding | Root cause | Resolution |
| --- | --- | --- | --- | --- |
| 1 | P1 | Service-only businesses can be given products, and their pages show product wording | No product/service distinction in the data model or API | Wording: PR 1. Model and enforcement: PR 2 |
| 2 | P1 | WhatsApp enquiries come in three formats; the product page has no quantity or total | Messages are built separately in three modules | PR 2 |
| 3 | P1 | On phones, Discover filters filled the first screen before any result | All filters always expanded | PR 1: collapsible panel with active count |
| 4 | P1 | On phones, the homepage town list could cover the Search button | List closed only on an outside tap, not when focus moved | PR 1 |
| 5 | P2 | No sorting or result counts in the directory | Not implemented | PR 1: sort in the URL, real database counts |
| 6 | P2 | About 440 literal colours, including about 100 dark greens and 60 browns and creams | Nine layered stylesheets, each with its own palette | PR 1: 13 tokens and a guard test |
| 7 | P2 | Dark green email link on the black product panel was unreadable | One link style used on both surfaces | PR 1 |
| 8 | P2 | `/join` text clipped at 320 to 414px; product page overflowed at 320px | Unconstrained grid children and button row | PR 1 |
| 9 | P2 | Two nested `main` landmarks on 14 templates | Pages added `main` inside the layout's `main` | PR 1 |
| 10 | P2 | Unnamed icon buttons and selects in admin, catalogue and phone sign-in | Missing accessible names | PR 1 |
| 11 | P2 | Broken-image text when a photo failed before the page became interactive | `onError` attached too late | PR 1 |
| 12 | P2 | Every anonymous visit logs a 401 from `/api/auth/me` | Session check uses an error status for "signed out" | PR 2 |
| 13 | P2 | Analytics page views fire twice, with a malformed path | Inline config and an effect both send; `?` is missing | PR 3 |
| 14 | P2 | Intermittent React hydration error 418 | See below | PR 2: fixed by the Next.js 16.5.3 update |
| 15 | P2 | One business handle is hard-coded in `BusinessCard` | One-off display exception | Kept: an existing test requires it. See [bug-fixes.md](bug-fixes.md#known-limits) |
| 16 | P2 | Search and "List your business" were hidden on desktop | Icon-only search, no button | PR 1 |
| 17 | P3 | Card headings looked smeared | Browser-made bold on a single-weight font | PR 1 |
| 18 | P3 | Empty "Current batches" and "Offerings published 0" sections | Rendered without content | PR 1 |
| 19 | P3 | Missing `h1` on phone sign-in and during workspace loading | Heading rendered only after data loads | PR 1 |
| 20 | P2 | The CI browser suite already failed on `main` | Two assertions had gone stale: an ambiguous search button and the join hero colour | PR 1 |

### Hydration error 418

It appears on different pages at a low, load-dependent rate. With the service worker blocked, Next 16.0.10 showed it on 25 of 200 loads and an otherwise identical build on Next 16.5.3 on 0 of 200, run side by side. With the service worker active, both showed 0 of 200. This points to the framework version rather than a FreshPick component, but it is not a proven cause.

## Before and after

Fixture data, not real businesses. Before is on the left, or on top for desktop.

![Discover on a phone](images/revamp/discover-mobile.jpg)
![Product page on a phone](images/revamp/product-mobile.jpg)
![Discover on desktop](images/revamp/discover-desktop.jpg)
![Homepage on desktop](images/revamp/home-desktop.jpg)

## Not applicable

- **Product variations:** the data model has none, so none are shown. Adding them is a product decision.
- **Ratings, stock levels and online checkout for listings:** no such data exists, so nothing is displayed.

## Overlapping work

Pull requests #281, #282, #295 and #296 are open and touch some of the same files. They were left untouched and need a decision before merging.
