# Data, Community & Business Growth
One consolidated release. No LLM calls, paid services or new dependencies.
- Admin CSV intake: 1–50 sourced businesses, duplicate checks, private review queue, 90-day stale view.
- Approved business product CSV: 1–30 unpublished drafts; duplicate names skipped; individual review and publication required.
- Reconcile a reviewed prospect only to the already-public supplier of a verified claimant; explicit administrator confirmation, audit trail, reversible redirect and suppression of duplicate directory/home/newsletter/sitemap entries.
- Named collections: private by default, up to 30 collections/50 saved URLs; revocable 256-bit token, sharing restricted to currently public businesses and products. Editing revokes links. No account information in shared pages.
- Supplier CRM: private notes, follow-up date, business-reported outcomes, separate from customer quotation state.
- Price and business-declared dietary filters for products; no allergy guarantee. Selected common spelling substitutions, not general fuzzy or semantic search.
- First item publication timestamp: historical published rows use creation-date approximation, drafts receive timestamp on first publication. Not necessarily the first date the supplier profile was public. Fresh shelf, following and digest use publication time.
- Existing routes, data and authentication remain; one additive Prisma migration, new private tables with RLS and no direct API grants.
## Release gates
Apply migration to isolated staging first; verify existing rows, first publication/republish semantics, approved/unapproved imports, duplicate and stale review behavior, canonical fallback, collection isolation and revocation, CRM ownership and customer response exclusion, filtered metadata and mobile/keyboard navigation. Review CI production dependency audit and screenshots, test full build and public routes. Do not run npm audit fix --force or merge before migration/build verification.
## Limits
No actual business or product data imported. No verified allergen/ingredient certification, general typo-tolerant indexed search or geospatial ranking. No measured performance improvement, no payment integration, no blanket dependency upgrades. Existing hosting costs continue.

## Security audit and verification
The completed CI run for PR #227 reported 46 production-dependency findings (1 low, 18 moderate, 22 high, 5 critical). Several suggested remediation versions are breaking or outside the declared dependency ranges. This release uploads the current audit JSON as a CI artifact and adds isolated PostgreSQL checks; it does not claim to remediate those dependency findings. Review the report and update the lockfile with compatibility testing before declaring the security issue closed.
