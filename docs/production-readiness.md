# Production readiness

Checked 25 December 2026. Nothing has been merged or deployed.

## Pull requests

| Order | Pull request | Base |
| --- | --- | --- |
| 1 | [#304](https://github.com/FreshOnTime/newfreshontimewebsite/pull/304) Design system and public site | `main` |
| 2 | [#305](https://github.com/FreshOnTime/newfreshontimewebsite/pull/305) Marketplace workflows and security updates | #304 |
| 3 | [#306](https://github.com/FreshOnTime/newfreshontimewebsite/pull/306) SEO, performance and quality | #305 |

GitHub's browser tests run only on pull requests into `main`. They passed on #304. For #305 and the third, the same suites passed locally on a clean database, and will run on GitHub once each is retargeted to `main`.

## Status

PASS means there is evidence from a test or measurement. PARTIAL means part is missing or unproven.

| Area | Status | Evidence and gaps |
| --- | --- | --- |
| Homepage | PASS | No overflow at nine widths; visual and journey tests |
| Navigation | PASS | Keyboard, menu and search journeys |
| Discover | PASS | Filter, sort, search and pagination journeys |
| Business profiles | PASS | Product, service and mixed journeys. Meals on Vehicles is still shown by name only on cards |
| Product pages | PASS | Quantity, total and enquiry journeys. Variations do not exist in the data, so they are not shown |
| WhatsApp | PASS | Message format tested. No message was sent |
| Business onboarding | PASS | Registration, draft and approval journeys |
| Business dashboard | PASS | Add, edit and publish journeys |
| Admin | PASS | 31 routes checked; approval journeys |
| Authentication | PARTIAL | Email sign-in, simultaneous sign-in and permissions tested in a browser; sign-out was not tested in a browser. Google and phone sign-in need live credentials |
| Email | PARTIAL | Templates and queue tested. No test inbox, so delivery and real mail apps are unchecked |
| Analytics | PARTIAL | Events tested in a browser with a dummy ID. Google Analytics itself was not accessible |
| SEO | PASS | 188 of 188 production sitemap pages pass; SEO score 100 |
| Structured data | PARTIAL | Unit tested. Google's Rich Results Test has not been run |
| Performance | PARTIAL | Desktop 100. Mobile 88 to 92 and estimated largest paint above target. INP not measured |
| Accessibility | PARTIAL | No axe findings in 212 page views. No screen reader test, so WCAG 2.2 AA is not certified |
| Security | PARTIAL | Critical advisories 5 → 0, high 24 → 11. `xlsx` has no fix. Not a penetration test |
| Deployment | BLOCKED | Needs your approval and the production migration |

## Test results

| Check | Result |
| --- | --- |
| Unit tests | 1,062 passed, 1 already skipped |
| Release tests | 19 of 19 |
| Types and production build | Pass |
| Lint | 0 errors, 49 warnings |
| Marketplace journeys | 19 of 19, plus the analytics journey on a build with a dummy ID |
| CI browser suites | All pass on a clean database |
| Crawl | 186 page visits at nine widths: no overflow, broken images or unexpected errors |
| Go tools | Tests and vet pass |

The last crawl showed one 403 in the console: a customer who has no business opens `/profile/growth`. The refusal is correct.

Not run: `npm run test:smoke`, the checkout database check, real devices, Safari and Firefox.

## Release

1. **Ship the security update first.** Production runs Next.js 16.0.10, which has published critical advisories. Commit `bf842600` applies to `main` on its own.
2. Back up the database, then follow [PRODUCTION_RELEASE_CHECKLIST.md](PRODUCTION_RELEASE_CHECKLIST.md).
3. Merge #304.
4. Before #305 reaches production, run `npx prisma migrate deploy` against the production database. Vercel builds stop until this is done. The migration adds one column with a default, so the current site keeps working.
5. Merge #305, then the third pull request, retargeting each to `main`.
6. In admin, mark the businesses that offer only services. Existing businesses default to products.
7. Follow the Google Analytics steps in [analytics-events.md](analytics-events.md#to-do-in-google-analytics).
8. Run Google's Rich Results Test on one product and one service business.

No environment variables were added.

**Rollback:** promote the previous Vercel deployment. Leave the new column in place; older versions ignore it.

## Decisions needed

- Should Meals on Vehicles keep its name-only card?
- What should replace `xlsx`? It reads files uploaded by suppliers and administrators.
- Is a cookie consent prompt legally required?
- Pull requests #281, #282, #295 and #296 overlap this work and were not changed. Which are still wanted?

## Documents

[Website audit](website-audit.md) · [Design system](design-system.md) · [Bug fixes](bug-fixes.md) · [SEO audit](seo-audit.md) · [Performance](performance-report.md) · [Analytics](analytics-events.md)
