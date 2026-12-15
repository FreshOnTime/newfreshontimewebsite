# Lifestyle release gate — second of two implementation PRs

Stacked on PR #292. This change adds a homepage product shelf, saved hearts on catalogue cards, shared lifestyle design tokens, updated branding metadata and redirects for retired passport and trail routes. Historical saved records and passport API/storage are retained, not deleted.

Release checklist (not yet verified):
- Full TypeScript, lint, build, unit/API tests and browser workflows green.
- Verify all new business types can register, be approved, create/edit and publish a product in their own storefront.
- Verify direct WhatsApp links and persisted vendor-specific enquiries with two distinct vendors.
- Review every route at mobile, tablet and desktop; check contrast and keyboard navigation.
- Inventory remaining old feature links; verify historical bookmarks and sitemaps.
- Confirm existing CMS custom content and business data are preserved.

Known unfinished scope: product variants and richer inventory/media fields, cross-vendor bag overview, full route-by-route visual refresh, new lifestyle photography, complete legacy checkout/API retirement audit, verified visual screenshots and full end-to-end acceptance. No new payments, billing or delivery service is introduced. Do not mark ready or merge until remaining scope is addressed and checks pass. Local execution was unavailable; GitHub CI is the available validation path.
