# FreshPick growth operations

Use the freshpick-growth skill alongside seo-audit, ai-seo and the reviewed seo-links methodology. Registry is a research queue, not a list of approved submissions. See backlink-opportunities.csv for public source evidence discovered on 2026-12-15. Review means ready for human evaluation, not accepted by a third party. No contacts, raw emails or private journalist requests in this public repo.

Daily: use an authorized agent/web search to discover relevant food, tourism, editorial and directory pages; record primary-source URL, exact target, cost, eligibility and date. Deduplicate and reject low-quality or irrelevant sources. Use authorized HARO or SourceBottle messages, manually export minimal permitted fields locally; run Go triage against deadlines. Do not scrape inboxes or register accounts without authorization.

Weekly: run Go registry report and evidence verification, review Search Console/GA4 through existing read-only scripts when authorized, inspect internal links and content gaps using Phase 1/2 audits. Save historical snapshots privately or in sanitized CI artifacts. Existing production health workflow continues separately.

Backlink verification: collect an authorized public page snapshot with actual HTTP status, final URL, observed UTC time, evidence reference and DOM anchor list (href, rel, text). The Go utility checks exact source/target matches and records link attributes. Non-200 responses and absent links are observations, not proof of removal or permanent absence. A previously confirmed link requires subsequent verification. No automatic browsing or HTTP fetch in this utility. Use a browser only where permitted; honor robots and terms, avoid login, CAPTCHAs and rate-limit bypass.

Approval gate: draft pitches only; every external submission, paid API, publication or account creation needs human approval. Journalist platforms may restrict AI-generated pitches; obey the specific rules, use verified human expertise, and never impersonate a source. No mass submissions or paid ranking links. Do not use the 500-prospect goal as a quota.

The scheduled workflow validates and summarizes repository evidence; it does not run a search agent or subscribe to journalists. Actual daily discovery and inbox monitoring remain dependent on an authorized agent/provider. No live backlink count, competitor backlink data, or search performance was measured in this checkpoint.
