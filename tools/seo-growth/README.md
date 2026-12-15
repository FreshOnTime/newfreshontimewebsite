# Go SEO growth evidence

Run from tools/seo-growth:

    go test ./...
    go vet ./...
    go run . -registry ../../seo/backlink-opportunities.csv -evidence ../../seo/verified-backlinks.json -journalists ../../seo/journalist-opportunities.json

This dependency-free, offline utility validates the research registry, deduplicates exact source/target pairs, summarizes status and classifies the latest authorized backlink observation per prospect. It never sends requests, email, writes registry state or publishes content.

Observation JSON array fields: id, source_url, final_url, http_status, observed_at (RFC3339 UTC or offset), evidence_ref, anchors (array of href, rel, text). Only an actual authorized public page observation with matching source/final URL and status 200 can establish an observed matching anchor. Relative anchors resolve against the final URL; fragments are ignored. A redirect or failure is unverified. The number observed is a count of prospect records with observed anchors, not referring domains or independently audited backlink totals. For newly published URLs, add a new prospect record with that exact source URL. Evidence must be collected independently from a browser or authorized provider; no network fetcher is bundled.

Journalist request JSON fields: id, source, topic, deadline (RFC3339). This is a simple deadline and keyword triage, not an eligibility or expertise decision. Only use an authorized export and keep confidential source requests and evidence outside the public repository. The checked-in evidence arrays are intentionally empty.

The weekly GitHub Actions workflow tests and reports the committed evidence, with no secrets or paid APIs. It does not discover or collect new evidence automatically. A repo-connected research agent must refresh the registry; authorized journalist subscriptions or exports are prerequisites. See seo/growth-playbook.md.
