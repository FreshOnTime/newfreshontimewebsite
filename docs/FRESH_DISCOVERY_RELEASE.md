# Fresh discovery release — phase 1
This additive release introduces CMS-managed Fresh this week, Available this weekend and New on FreshPick sections; /fresh and /drops pages; and sitemap discovery. It reuses existing MakerItem, MakerBatch and Supplier models. No database migration is required. New means record creation within seven or 30 days, not product launch or approval time; add publication timestamps in a future migration if needed. No manufactured listings, ranking, order processing or payment functionality.

Only public approved active businesses and published non-blocked items are eligible. Non-venue offerings and food gifts are included; sold-out/expired batches are excluded. Weekend date boundaries are in Asia/Colombo. Homepage shelves hide when empty or unavailable; dedicated pages show a truthful empty/error message. Dedicated feeds are capped at 48 entries; pagination can be added when volume warrants it. Existing CMS configurations are extended in place, preserving copy, order and visibility.

Verification: run Jest, TypeScript, build and mobile browser checks. Use staging fixtures for public/unpublished/blocked/expired/sold-out cases. Verify CMS saves and direct-contact links; no production migration or seed is needed.

Follow-up PRs: persistent saves/follows and opt-in notifications; discovery events and supplier analytics; requests and quotations; ownership claims; wholesale. Do not retire legacy commerce data until dependencies and retention obligations are reviewed.
