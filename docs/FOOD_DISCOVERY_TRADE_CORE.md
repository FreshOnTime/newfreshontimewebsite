# Food Discovery and Trade Core
FreshPick is a food discovery, publishing and business relationship network, not an agentic platform. This release has no new package dependencies, paid AI APIs, model calls, schema changes, or new external services.

## Changes
- Directory matching accepts up to eight distinct words across public fields. Existing publication/permission filters and pagination are retained. This is deterministic substring matching, not full-text relevance, typo correction, geospatial distance or semantic search.
- Trade filters by town, maximum unit price, MOQ and lead time; stable price and lead-time sorting. Unpriced records are not treated as zero; quantities are minimum order sizes, not inventory.
- Buyers can explicitly select 2–5 approved businesses to receive a common requirement. A serializable transaction checks every target, account ownership, future date and active-request quota, then creates independent existing FoodRequest records. Item-specific wholesale requests retain existing single-target validation. Quote comparison is private and manually selected; choosing one does not close others or create a contract. No group-level award, payment, automatic matching or persistent shortlist.
- Business Studio has actual request pipeline counts, including expired requests and selected quotations. Selected quotations are not revenue or confirmed orders.
- Following suggestions use the public business types/specialities of businesses explicitly followed by the authenticated user. No new browsing profile. Saved picks can share individual public URLs, not private lists.
- Admin intake creates pending sourced prospect records with an audit log and exact case-insensitive name/area duplicate checks against existing prospects and suppliers. Human identity, accuracy and rights review is mandatory before approval. No scraping, production data import, automatic claim transfer or canonical merge.

## Verification before merge
Run existing CI, visual review, and preview. Verify search across words, pagination with trade filters, unpublished/restricted business exclusion, single and multi-request flows with separate accounts, quota/concurrency and own-business rejection, stale quote protection, comparison and account-switch isolation, recommendations and sharing, admin-only intake, duplicate rejection, unpublished pending records, and review approval. Test mobile multi-select and keyboard access. No real customer data or accounts in CI. Confirm production migrations from earlier releases are applied before deploy.

## Next work
Business coverage requires actual sourcing and review. Canonical identity reconciliation, publication timestamps, full-text/trigram indexing, geographic ranking, persistent shareable collections, conversion verification, durable jobs, subscription checkout, and mobile apps require additional work. Do not claim search latency improvement without measurement. Existing email provider and hosting costs remain; incremental LLM spend is zero.
