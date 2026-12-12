# Organic release checks

Run the application on an isolated migrated database. Set MCP_ALLOWED_ORIGINS to the isolated origin only. Run npm run test:release, npm run check:http -- http://localhost:3000 and npm run check:seo -- http://localhost:3000 1000. Run scripts/seo-browser-audit.mjs with Playwright and the editorial fixtures as in visual review CI. Inspect warnings even when the exit status is zero. An orphan candidate has no inbound anchor from other sampled sitemap pages. Links outside the sample and redirects to unlisted destinations require separate inspection. JSON-LD syntax and graph checks do not establish rich result eligibility.

## Data and approval

The existing CMS is the status inventory. Distinguish updatedAt from actual editorial review. Use the discovery desk to check sources, license, accessible headings, meaningful link text, dates and localized names. Never add unsupported ratings, prices or offers. The market desk flags consecutive changes of 50% or more inside one comparable series in a transcription for human review. This threshold is a triage choice and has no statistical significance.

After index access is cleared, run PRICE_INDEX_ACCESS_APPROVED=yes node -r esbuild-register scripts/discover-price-reports.ts HARTI (or CBSL or DCS). The opt-in command scans a fixed index for direct document links only. It never downloads those documents. Inspect the provider, period, format and license. A missing or changed index fails closed. Do not schedule ingestion without stable format fixtures, reuse rights and a verified provider-specific parser. Use the transcription workflow in MARKET_PRICE_INTELLIGENCE.md.

## Weekly measurements

In /admin/search-performance import a Search Console export for one period with dimensions query and page, clicks and impressions. Use simple integer counts and the www FreshPick origin. Standard separate queries and pages tabs cannot be joined to infer pairs. Keep exports private. Compare like durations using identical property, country and search type. Record indexed counts from the Pages report separately. When existing GA tracking is configured, check freshpick_calculator_used (first worksheet change per mount), freshpick_price_csv_click (click intent), freshpick_business_application_submitted and freshpick_whatsapp_contact_click. Filter to organic landing sessions and compare returning users by week. No price inputs, query text or contact fields are sent by the new events. No live dashboards or field measurements are assumed.

For citation tests, repeat the same questions monthly in clean sessions. Record engine and version, date, locale, exact prompt, cited URLs or none, quoted claim, supporting source, observed date, accuracy (supported, contradicted or uncertain) and reviewer. Sample questions include “What is kottu?”, “How can I compare rice prices for the same market?” and “Where can I check Colombo breakfast options?” Record unavailable evidence explicitly. Separate whether a citation exists from whether the answer is accurate.

Collect LCP, INP and CLS at the 75th percentile by device from field data when available. Browser checks here cover structure and overflow only. Confirm rights before adding new photography. No assets are introduced.
