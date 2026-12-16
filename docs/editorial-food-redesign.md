# FreshPick editorial food direction — first slice

Scope: homepage only; keep existing brand wordmark, CMS data, authentication, existing routes and database unchanged.

- White #FFFFFF, gallery #F6F7F6, ink #111312, forest #1F5C38, rules #E1E5E2. Existing locally hosted Instrument Serif, system sans and monospace metadata. No new font downloads.
- Existing credited editorial photographs illustrate craft, not a named supplier. Real maker images come from approved records; missing imagery has a typographic fallback.
- Homepage: maker and weekend batch discovery, food stories, custom quotations and maker onboarding. Existing guest quotation flow remains authoritative; no implied payment or reservation.
- Preserve CMS SEO metadata and honor the existing weekendDrops, newBusinesses and business section enable flags. Fixed editorial copy and limited section selection are intentional; migrate CMS controls with review before broader rollout.
- Existing /gifting, /requests/guest, /dashboard, /drops and /makers remain canonical routes; no redirect of legacy product URLs in this slice.
- Follow-up: global chrome and trilingual review, focused brief UX using existing quote schema, eligibility and idempotency tests, payment verification and fulfilment policy before any prepaid drop.
- Required checks: npm run test:release, npm run lint, npx tsc --noEmit, npm run test:unit -- --runInBand, npm run build, responsive browser checks at 375 and 1440px. Not executed in connector-only environment. Draft PR must remain unmerged until reviewed.
