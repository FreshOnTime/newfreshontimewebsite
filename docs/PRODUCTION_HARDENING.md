# Production hardening
Current public product is discovery, not direct commerce. This release preserves existing schema, auth providers, API fields, redirects and legacy order records. The admin growth API retains its prior response when no page parameters are supplied. New page controls are independently bounded.

## Release gates
- Run npm ci, npm audit --omit=dev, npx tsc --noEmit, npm run test:unit -- --runInBand, npm run build.
- Review GitHub Dependabot alerts and lockfile. Do not use npm audit fix --force. No blanket dependency upgrade is included.
- Verify production identity, backup and all repository migrations (including 20261201160000_growth_platform) using npm run check:production. Delivery-pricing failures may refer to legacy commerce; do not configure fictitious delivery pricing. Apply migrations only to a verified project with an approved rollout.
- Test with two isolated member and business accounts plus an administrator: registration, verification, password recovery, role denial, approval, publication, claim and quote transitions, plan expiry, cross-account isolation.
- Review journal scroll, dropdown keyboard operation, mobile layout at 320/390/820/1440px, canonical sitemap, robots and public page responses. Never use production customer credentials in CI.
- Schedule discovery-digest once weekly on exactly one approved worker host; run outbox separately with verified SendGrid configuration. Test opt-in and cancellation on staging. Do not enable legacy recurring fulfilment.
- Populate only real consented or properly sourced businesses and verified listings; review duplicates and evidence. No synthetic products or fake analytics.
- Billing remains manual. PayHere requires approved merchant configuration, webhook verification, idempotency and separate staging acceptance.
- Roll back application to the previous deployment if release fails; preserve database history and do not automatically reverse migrations.

## Scope remaining
Full browser automation, dependency upgrades, production migration/worker activation, actual listing ingestion, billing and remaining design migration require further verification. A successful build alone does not certify production.
