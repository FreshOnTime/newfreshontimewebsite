# FreshPick discovery data engineering and ownership claims

## Scope and source governance
Use owner-submitted public business facts, licensed directories, authorized API exports, permitted public sites and manual research. Source authorization and publication rights are different decisions. Meta account access does not authorize mass collection or republication: require applicable official API permissions and approved use; never ask for passwords/session cookies, bypass controls or harvest personal profiles, messages, residential addresses or private phone numbers. Review Sri Lanka PDPA applicability, data rights, licenses, correction and deletion obligations. No photo, logo, full menu or caption copying without appropriate rights. The starter does not fetch websites or connect to Meta.

## Pipeline
Raw: authorized, minimal JSON exports in a private, access-controlled location; immutable batch manifest (source, retrieval date, license, checksum), short retention and deletion handling. Do not persist raw personal data or secrets. Silver: normalize names, locations, taxonomy and official URLs; validate fields; detect duplicates, including existing owner pages. Gold: existing discovery_prospects queue, pending/not_assessed only; admin verifies facts and permission before publication. Separate ownership claims from ingestion; do not auto-create user accounts or suppliers. Later add ingestion_runs, source_records, evidence per field, change history, source-level access, dead-letter queue and deletion ledger. Use PostgreSQL and a small scheduled worker, not Spark/Kafka initially; move raw exports to private object storage when required.

## Run the starter
From a checked-out branch with npm ci and generated Prisma client:
```sh
node scripts/stage-discovery-prospects.mjs candidates.json
node --test scripts/stage-discovery-prospects.test.mjs
# Set FRESHPICK_DISCOVERY_DATABASE_URL securely in the shell to a STAGING database, then:
node scripts/stage-discovery-prospects.mjs candidates.json --apply
```
Never put database credentials in the file, logs or git. Dry-run does not connect to the database. Input is a JSON array (max 500 per batch); sample:
```json
[{"name":"Example Bakery","category":"Bakery","area":"Colombo","sourceUrl":"https://example.com/business/bakery","website":"https://example.com/bakery","sourceKind":"owner_submission","authorizationReference":"Owner consent record EXAMPLE (synthetic)","retrievedAt":"2026-11-29T00:00:00Z","products":"Bread and pastries"}]
```
Do not import the synthetic sample into production. Use a record-specific public source URL. The script rejects unknown fields, credential-like URLs and missing provenance. It stages only unapproved rows; exact source, official URL or name+area matches are flagged, not merged. Dry-run checks within a batch only; apply rechecks existing directory and owner pages transactionally. This is a prototype: full provenance tables, fuzzy entity resolution, refresh/reconciliation and source-specific adapters are follow-ups. Never auto-approve. No production migration or data write is part of this PR.

## Claim workflow (proposed, not implemented)
Public independent listing -> Claim this business -> verified FreshPick account -> select relationship and private proof (official website domain challenge, authorized business social account, or manual review of appropriate evidence) -> pending claim -> administrator checks identity and conflicts -> transaction links owner to canonical business entity, records audit and prevents conflicting approved claims -> Business Studio. Account email verification alone is not ownership proof. No SMS or SMTP changes needed.
Suggested additive data model: BusinessClaim(id, prospectId, claimantUserId, status, proofType, privateEvidenceRef, reviewedBy, reviewedAt, reviewNotes, createdAt, updatedAt). Unique pending claim per claimant/listing; enforce one approved ownership transition per listing, allow disputed/withdrawn/denied state; require authorization on all endpoints and private evidence storage. Ownership approval must not silently grant administrative roles. Reuse existing Supplier/business approval workflow; avoid overwriting existing owner profiles. Keep stable /places/:id as canonical or permanently redirect to published /makers/:handle only after public profile is ready; update directory, sitemap, links in the same transition. Preserve historical listing provenance and correction/remove path. Do not expose private claim evidence or index pending routes.

## Acceptance tests for next phase
Authenticated ownership checks, claimant cannot approve self, invalid and duplicate claims, concurrent approval conflicts, verified account recovery, existing business mapping, private evidence access, takedown and audit trail, unclaimed/claimed display, canonical and sitemap continuity. No SEO ranking promises: publish useful, original, reviewed information, not thousands of thin scraped pages.
