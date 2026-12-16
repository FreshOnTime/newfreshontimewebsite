# FreshPick UI/UX baseline audit — 2026-12-16

Status: source-level audit and baseline regression repair only. Browser screenshots, skill installation, runtime behavior, accessibility measurements and production build have not been verified. Do not merge on this report alone.

## Findings and priorities

| Priority | Evidence | Action |
| --- | --- | --- |
| P0 | app/page.tsx overrides legacy CMS hero strings inline and the provider directory link disappeared; CI run 49650624784 reports three failed tests | Preserve effective CMS content, restore provider route, rerun all checks; replace brittle source-string tests with behavioral checks in a follow-up |
| P1 | HomeCover places search beneath eight category links and offers two hero actions plus three image links | Put search and location in the primary discovery area; retain one primary action; test a single lead photograph |
| P1 | HomeCover.module.css includes multiple contradictory generations of hero styling; globals.css and discovery styles also define palettes and typography | Inventory live selectors before removing obsolete rules; consolidate public tokens without affecting studio, admin or auth |
| P1 | app/page.tsx contains up to eleven prioritized CMS sections plus independent providers, lifestyle links and extra navigation; sitePageConfig defines nineteen section types | Reduce first-screen competition and duplicate shelves; ensure CMS visibility and ordering are explicit and documented; keep existing routes accessible |
| P1 | FreshShelves, MakerCards and homepage provider articles use different card patterns | Establish shared photo, title, seller, price and action hierarchy, with real listing data and truthful missing-image states |
| P1 | Home hero promises lifestyle discovery while weekly shortcuts and several destination pages remain food-specific | Choose an initial commercial category based on actual inventory and purchase intent; align headings with approved product scope, not speculative expansion |
| P1 | Homepage business CTA describes publishing and contact but offers no quantified evidence of customer acquisition | Validate willingness to pay with a focused merchant cohort; measure qualified enquiries and renewal intent; do not invent revenue or conversion claims |
| P2 | Discovery exposes many scope/category/filter controls | Review real search behavior and progressive disclosure; preserve valid query parameters and deep links |

## Proposed public design system

Retain official logo and wordmark. Brand green #61B547 is a brand accent, not automatically suitable for white text. Proposed tokens: light green canvas #E8F4DF, white #FFFFFF, charcoal #191C19, text #152019, muted text #52525B, border #DCE3D7, dark green #315B29. Retain official orange only in approved brand assets. Verify all actual contrast pairs. Prefer existing sans for interface and consistent deliberate heading treatment; no additional font dependency until browser audit. Use 4/8/12/16/24/32/48/64px spacing, 44px minimum primary controls, 6–12px modest radii, consistent 4:3 or 3:2 listing photos and responsive grid. Treat these as proposals pending visual review, not implemented tokens.

## Homepage target

Header → clear discovery hero with search and town → concise categories supported by real inventory → Fresh this week → one business discovery shelf → relevant product or event shelf only when populated → merchant acquisition CTA → footer. Preserve approved features and URLs; secondary editorial, live and educational paths can remain available through discovery rather than dominating the homepage. No fake inventory, ratings, delivery, checkout, payments or fulfilment promises.

## Commercial pilot

Test a bounded purchase-intent segment such as cakes, hampers and gifting if sufficient real merchants exist. This is a hypothesis, not an approved pivot. Track search, profile view, product/menu view, WhatsApp click, vendor registration and published listing. A WhatsApp click is not proof of an enquiry, order or revenue. Confirm qualified enquiries and merchant outcomes with consenting businesses; compare willingness to pay, retention and acquisition costs before scaling. Existing analytics must be inspected before instrumentation changes.

## Execution gates

1. Repair baseline CI; run lint, TypeScript, Jest, release checks and build. Existing run: 951/954 passed, build and HTTP verification skipped.
2. On an isolated local or preview environment, inspect actual pages and capture baseline screenshots at 375, 390, 768, 1024, 1440 and 1920px. Do not use production data for destructive testing.
3. Review and load the requested skills: Taste Skill, Impeccable, UI/UX Pro Max, Anthropic frontend-design, Vercel web-design-guidelines, Emil design engineering. Inspect upstream instructions and executable scripts first. No skills have been installed by this audit.
4. Compare relevant consumer commerce and editorial references; confirm one art direction and inventory-backed category hierarchy.
5. Implement reusable homepage, listing cards, directory and storefront changes incrementally; scope studio and authentication separately.
6. Verify search, menu/product routes, provider scope, WhatsApp, onboarding, publication, authorization, SEO and analytics with real test data; inspect keyboard navigation, contrast, overflow and loading/error states.
7. Capture after screenshots and perform independent visual review; document actual test outcomes and unresolved issues.

## Baseline patch

The associated draft changes only the homepage's effective CMS hero props and restores a link to the existing provider scope in the expanded secondary navigation. Legacy copy fallbacks and current section priority are preserved. No tests are deleted, no dependencies added, no migration made, no deployment performed. This is not the requested full redesign.
