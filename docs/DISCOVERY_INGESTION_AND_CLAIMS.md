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

## Claim workflow

Claiming is built. A business can see its page before signing in, answer with one button, and have the page moved to its own account when an admin approves.

### Private claim link
1. Admin opens a listing (`/admin/discovery-prospects/<id>`) and selects **Create claim link**, **Copy message**, sends it by hand, then **Mark as messaged**. FreshPick sends nothing itself.
2. The link (`/claim/<token>`) has no time limit. A new link replaces the old one. The token is an HMAC of a random link ID signed with `JWT_SECRET`, so it is not stored; rotating that secret invalidates open links.
3. Opening the link changes nothing (WhatsApp opens it to build a preview). The owner presses one of:
   - **Claim my page**: WhatsApp number, what customers can send, corrections, then sign in or create a member account. No business registration form.
   - **Publish it for now, I'll claim later**: the same details, no account.
   - **Ask for changes**: a text box.
   - **Don't list us**: hides the listing at once. The import never adds it again.

The public **Claim this business** button (`/claim/listing/<id>`) leads through the same steps. Those visitors must also say how they are connected, cannot publish or hide anything, and a removal request waits for an admin.

### What an admin does
Owner-submitted values are held for review and never written to a listing by the claim page. The listing screen shows them beside the current values.
- **Approve claim** creates the business page from the listing, links it to the claimant's account (role `supplier`), publishes it, redirects `/places/<id>` permanently to `/makers/<handle>`, moves earlier requests to the owner and notifies them. If the account already has a business page, the listing is linked to it and only empty WhatsApp and button settings are filled in. A page with the same name or number triggers a warning with the choice to link or create a separate one. Admin and staff accounts cannot own pages.
- **Publish listing** is the final check for "Publish it for now".

An admin can publish a reviewed pilot as an independent, unclaimed listing. Publication clearance is an editorial decision. It leaves owner consent, account ownership and outreach status unchanged. The private invitation remains valid. Public removal requests go to an admin for review. A private refusal hides the page immediately and blocks republication.

### Pilot import
`npm run pilot:seed` adds the businesses in `data/pilotBusinesses.ts` as private listings labelled `pilot`. It matches existing records by name and area (aliases cover renamed records), fills empty fields, replaces unreviewed links but never reviewed public ones, and changes nothing on a second run. It refuses a non-local database without `--confirm-remote`; `--dry-run` previews.

### Orders, bookings and questions
Buttons appear only when the business turned them on and has a valid WhatsApp number. Pressing one saves a `CustomerRequest` with a short reference and opens WhatsApp with the message written by `lib/enquiry.ts`. A saved request is "started", not sent: it counts as confirmed only when the owner marks it Confirmed. Owners see requests and quote requests at `/dashboard/requests`; admins at `/admin/requests`; the pilot funnel is at `/admin/pilot`. Names and notes are private to the business and admins.

### Not covered
Ownership is checked by an administrator's judgement: there is no automated domain or social-account challenge. There is no data-retention job for saved requests.

## Western Province imports

In Admin → Independent listings, open Import businesses. Search OpenStreetMap inside Western Province, optionally within 5, 10 or 25 km of central Colombo. A search returns up to 4,000 tagged features. Narrow the search if truncated. Alternatively upload an Overture Places GeoJSON FeatureCollection up to 3.5 MB with LK Western Province addresses, source datasets and point coordinates. Use only the supported CDLA data. See https://docs.overturemaps.org/guides/places/ for licensing. Unsupported sources are skipped.

Preview does not write records. Check each business, then select up to 100 to save privately or publish independently. Saving checks existing records again, including removals. Both options create private claim invitations without sending messages. No contacts, images, reviews or opening hours are copied. The OpenStreetMap subset is attributed on cards and profiles and downloadable from /api/discovery/open-map under ODbL.
