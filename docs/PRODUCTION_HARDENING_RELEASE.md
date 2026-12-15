# Production hardening

PR #183 was merged before lint and build completed. The recorded failures are an unescaped apostrophe in app/error.tsx and references to removed catalogue state in MakerStudio. This release fixes both and adds regression coverage.

Pending business edits now use the same review version as administrator approval, increment it, and recheck duplicate contact details. An approval race returns 409 rather than rewriting reviewed details. Email comparisons are case insensitive; existing duplicates are not deleted. This is not a global unique-phone constraint or a complete duplicate prevention guarantee.

Application reviews now record an audit event inside the same transaction as the approval and notifications. Audit failure rolls back the review. Disabling a business clears its published flag; profile writes recheck approval in the update predicate. Other owner writes still need a concurrency audit. Audit and notification management are linked in the administrator navigation. Session refresh has a 10-second transport abort to avoid a permanently stuck shared refresh.

One security-only migration now enables RLS and revokes public/anon/authenticated table grants on ten server-only tables, including Prisma migration history, mail outbox and notification receipts. No new paid dependency or account provider switch. Existing production serves PR #177. Do not merge or deploy until the exact head passes lint, tests, build and visual review. Supabase SMTP and legacy account migration remain unverified. Production latency, Lighthouse scores and authenticated smoke tests remain outstanding.

Database audit found ten tables with RLS disabled and direct anonymous/authenticated grants. Existing server connections use the postgres owner; application data is accessed through Prisma server endpoints. The migration does not FORCE RLS or grant browser roles new policies. It preserves owner/service access and existing records. No attempt was made to read private records via the public API. The prior access configuration is a potential exposure, not proof of data theft. Review historical Data API logs, token exposure and incident-response requirements separately. Unused indexes are not removed without workload evidence. Supabase pg_trgm extension warning is deferred pending dependency review.


## Onboarding and publishing hardening (29 November)
No SMS, OTP, SMTP or email-delivery infrastructure changes. This branch adds phone normalization, pending application editing, debounced drafts, specialty restoration, flexible public contacts, retry-safe creation request IDs, article version checks, saved profile preview, client-side pagination and durable listing moderation. Apply the additive Prisma migration before rolling out code. Historical unpublishes are not reclassified. CI and staging tests remain required; full server-side pagination and distributed rate limiting remain follow-up work.
