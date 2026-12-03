# Discovery release consolidation

Base: latest main at f250e4cc59a061357b589cfe88c888e3efb90ee0 (Breakfast Trail #243 already merged by another actor). Preserve current discovery-first homepage, Christmas hamper comparison, Food Map, Passport, Saved Picks, dashboards, and current SEO metadata.

## Retained work
- #239: Kitchen, Garden, In Season, This Weekend, Business of the Week, share cards, CMS recipe support and seeded recipe guides. Applied feature changes to current main rather than merging its stale homepage or dashboards. Existing business growth tools already cover the old Maker Studio change.
- #234: preserve canonical CMS-backed Christmas route, existing Journal/feed/sitemap wiring and editorial controls. Enrich the original seed with the longer article and source links only when its original body, title, category, summary, publication status and source remain unchanged. Do not replace with a static route or overwrite edited content.
- #212: current main already has carousel radius and a single Clear filters action; preserve newer directory UI and shared design tokens.
- #243: already merged; no duplicate implementation.

## Closed/deferred source branches (not deleted)
- #169: superseded homepage redesign; current design retained.
- #161, #159, #138: subscription box, checkout/fulfilment and grocery planner do not fit the current discovery-only product. Do not revive commerce flows.
- #209: unique offline-tested ingestion engine, deferred until reviewed source permissions, staging endpoint and security/operational review. Do not enable a crawler or schedule in this release.
- #197: unique lifecycle integration gate deferred, not represented as passing: its old script expects an authentication flow that failed with HTTP 401 and requires a current auth/fixture rewrite. Keep branch for recovery; do not add a known-broken gate to current release.

## Verification
Repository source comparison and selective patch integration were performed using GitHub. No local checkout, dependency installation, database migration, browser execution or visual screenshots were available in this session. Existing CI and visual review must pass on the consolidated head before merging. Added visual-review routes for new hubs, the recipe and Christmas tradition. Check both migrations against isolated staging, edited/unpublished CMS record preservation, member/admin flows, share cards, and homepage mobile/desktop regressions. No production mutation, schedule activation, merge or manual deployment is part of this branch work. Recipe content was not kitchen-tested; previous article sources retained, not independently reverified here.
