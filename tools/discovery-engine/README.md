# Discovery Engine — bounded first release

A portable batch worker with a separate FreshPick ingestion adapter. Kept in the FreshPick repository for this first integration, but the Python worker has no application database dependency and can be extracted to a standalone repository. Do not share direct database credentials across products.

## What works in code
- Explicitly reviewed HTTPS source registry (1–20 URLs per job); permission reference required. Business, service business and RSS/Atom adapters.
- Robots check, public-IP-only pinned TLS, no redirects or login sessions, bounded response sizes and timeouts. Fail closed on inaccessible robots files or ambiguous structured metadata. No general search, recursive sitemap crawl, browser automation or Meta integration yet.
- Extract Sri Lanka businesses from unambiguous schema.org structured data and explicitly nested offerings. Missing facts stay missing. Service candidates and news references are exported separately; only food candidates go to FreshPick.
- POST /api/internal/discovery/ingest authenticates a dedicated long secret, bounds batch/body size, validates the taxonomy, deduplicates by normalized source/website or name+area against existing business profiles and prospects, and writes only pending candidates with Prisma serializable transactions. No auto-approval, account creation, ownership changes or direct runner DB access. The duplicate scan deliberately stops above 10,000 records per table; indexed keys, rate limits, durable per-field provenance, job history and product-level candidate rows are next.
- RSS export holds title, link, published date (as provided) and source reference, not article bodies. A successful run may optionally archive structured output to a private S3 bucket; no public artifacts. No raw HTML lake or automatic cross-product synchronization yet.

## Test locally
```sh
python3 -m unittest discover -s tools/discovery-engine -p 'test_*.py'
npm test -- --runInBand __tests__/lib/discoveryIngestion.test.ts
# Configure your own reviewed source registry OUTSIDE git.
python3 tools/discovery-engine/runner.py --sources /private/sources.json --output /private/run.json
```
The example registry is synthetic; replace with actual approved sources, never import examples. The local command performs network acquisition; omitting --publish only prevents submission. Offline unit tests make no external requests. Output path must not exist. --publish means submit PENDING candidates, not publicly publish.

## Activate on GitHub Actions only after staging checks
1. Review PR and deploy its endpoint to staging. Generate a random secret (at least 32 chars) and configure FRESHPICK_DISCOVERY_INGEST_SECRET server-side only, never NEXT_PUBLIC.
2. In GitHub environment discovery-ingestion, set the same secret plus DISCOVERY_SOURCES_JSON containing reviewed source records; set FRESHPICK_INGEST_URL to the HTTPS endpoint and FRESHPICK_INGEST_STAGING_HOST to the exact approved staging host. Restrict environment access to main; protect main and workflow changes.
3. Set repository variable DISCOVERY_ENGINE_ENABLED=true only when ready; manual dispatch on main to verify, then daily 00:30 UTC (06:00 Sri Lanka). The job is disabled by default. No credentials on pull requests. Run logs contain counts only.
4. Optional successful-run S3 archive: create private bucket with Block Public Access, lifecycle expiry and encryption. Configure GitHub OIDC role limited to PutObject on discovery/ prefix, trust only this repository/environment. Set DISCOVERY_ARCHIVE_BUCKET, DISCOVERY_ARCHIVE_ROLE_ARN, DISCOVERY_ARCHIVE_REGION. No AWS keys in git. No AWS resources are created by this PR. R2 is a possible S3-compatible adapter later.
5. Review new records in existing FreshPick independent-listings admin queue. Never treat acquisition permission as publication permission; check facts and rights before approval. The existing review notes may be overwritten by admin review; durable lineage is a follow-up.

## Future independent engine
Search-provider adapter (only source discovery under permitted terms), authorized social APIs/owner submissions, Scrapy or Crawlee for allowed multi-page crawling, Trafilatura for licensed content extraction, optional Playwright/Cloudflare Browser Run for allowed JS-heavy pages, Dagster when multiple jobs require lineage, S3/R2 + Parquet for private source-backed data. Isolate consumer-specific access and retention: FreshPick food directory, Blu service directory, Saelior evidence-backed business insight. News metadata stays private until a consumer and reuse rights are approved. No blanket copying of posts, photos, menus or private personal information. No automated outreach or inferred claims of business deficiencies. Claims require independently verified ownership and are separate from acquisition. Keep website hosting unchanged until a separate compatibility and migration test.

## Deploy elsewhere
Dockerfile is a starter for portable container execution, not provisioned infrastructure. AWS ECS Fargate scheduled task via EventBridge Scheduler can run the same worker with configuration supplied securely, private volume/output sink and restricted IAM. Prefer no always-on EC2 until justified. Check credit eligibility, expiry, budgets and actual billing; Cloudflare Workers free CPU/browser time is bounded. Pin runtime/action digests and add integration/load/security checks before production rollout.
