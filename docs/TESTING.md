# Testing guide

This repository runs one command surface locally and in CI. Every suite is an
`npm run test:<suite>` script; `npm run test:all` runs all of them through
`scripts/run-tests.mjs`, which provisions a disposable PostgreSQL database,
manages the built server and prints a pass/fail summary.

Nothing here ever rewrites `.env`. Child processes receive an explicit test
environment; database suites refuse to run unless the target database is
locally named `freshpick_test`.

## Quick start

```bash
cp .env.example .env          # template already points at the local Docker DB
npm run db:up                 # PostgreSQL 16 on :5433
npm ci
npm run test:all:fast         # static + release + Jest suites
npm run test:all              # everything, including DB, build, HTTP, E2E and visual
```

Prerequisites for the full run: Docker (or a local PostgreSQL 16 reachable at
`TEST_DATABASE_URL`), `psql`, and Playwright Chromium
(`npx playwright install --with-deps chromium`).

## Suite matrix

| Command | What it covers | Needs |
|---|---|---|
| `npm run test:static` | ESLint, `tsc --noEmit`, app route conflict check, jobs bundle syntax | — |
| `npm run test:release` | `node:test` probe suites in `scripts/` | — |
| `npm run test:node` | All Jest node suites except smoke and components | — |
| `npm run test:unit` | `test:node` + `test:components` | — |
| `npm run test:api` | `__tests__/api/**` | — |
| `npm run test:lib` | `__tests__/lib/**` | — |
| `npm run test:ui` | Source-string UI checks in `__tests__/ui/**` | — |
| `npm run test:components` | Rendered component and hook tests (jsdom + Testing Library) | — |
| `npm run test:coverage` | Node suites with Jest coverage | — |
| `npm run test:db` | Migrate `freshpick_test`, double-apply the discovery seed, run DB constraint verifies, schema readiness | PostgreSQL |
| `npm run test:checkout-db` | Checkout/stock/subscription integrity in an isolated schema | PostgreSQL |
| `npm run test:build` | Production build against the test database | PostgreSQL |
| `npm run test:smoke` | HTTP smoke suite against a built app | PostgreSQL, build |
| `npm run test:http` | Discovery HTTP probes against a built app | PostgreSQL, build |
| `npm run test:e2e` | Playwright browser journeys (`e2e/**`) | PostgreSQL, Chromium, build |
| `npm run test:visual` | Existing responsive visual audit scripts | PostgreSQL, Chromium, build |
| `npm run test:audit` | `npm audit --omit=dev --audit-level=high` (report) | network |
| `npm run test:all` | All of the above, sequentially | everything |
| `npm run test:all:fast` | Static, release and Jest suites only | — |

Useful orchestrator flags:

```bash
node scripts/run-tests.mjs --list
node scripts/run-tests.mjs --only=db,checkout-db
node scripts/run-tests.mjs --skip=e2e,visual
npm run test:all:fast -- --only=unit
```

## Test database

- Local default: `postgresql://postgres:postgres@localhost:5433/freshpick_test`.
- CI: `postgresql://postgres:postgres@localhost:5432/freshpick_test` from the
  workflow service container.
- Override with `TEST_DATABASE_URL`; override only the port with `TEST_DB_PORT`.
- The orchestrator creates the database if missing, applies all migrations,
  and runs the seed twice to prove idempotency.
- `test:checkout-db` uses a unique `checkout_test_<timestamp>` schema so it can
  run alongside other suites.
- The existing guard scripts (`scripts/verify-*.mjs`) hard-assert
  `localhost` + `/freshpick_test`; do not weaken those checks.

## Where tests live

| Layer | Location | Style |
|---|---|---|
| API route handlers | `__tests__/api/**` | Mock `@/lib/prisma`, invoke exported `GET/POST/...` with a NextRequest-like object, assert status/body/side effects |
| Domain logic | `__tests__/lib/**` | Import functions directly; mock Prisma/providers; assert boundary cases |
| Root domain tests | `__tests__/*.test.ts` | Middleware, build wrappers, pricing, delivery policy |
| Source-shape UI checks | `__tests__/ui/**` | Read component source and assert copy/navigation contracts (fast regression net) |
| Rendered components/hooks | `__tests__/components/**` | jsdom + Testing Library; run through `jest.components.config.cjs` |
| Node script probes | `scripts/*.test.cjs|mjs` | `node:test` + `assert` |
| Database integrity | `scripts/verify-*.mjs` | Real PostgreSQL, isolated/localhost-only guards |
| Browser journeys | `e2e/**` | Playwright; fixtures from `scripts/e2e-seed.mjs` |
| Visual audit | `scripts/*-browser.mjs`, `scripts/visual-review.mjs` | Playwright screenshots and layout assertions |

## Conventions for new tests

1. Prefer behaviour over implementation detail; for route handlers assert the
   HTTP contract and the Prisma call shape.
2. Never touch a real database in `__tests__/`; mock `@/lib/prisma`. Real
   PostgreSQL belongs in `scripts/verify-*.mjs` or `e2e/`.
3. Never send real email/SMS/push or call external networks.
4. Dynamic route params are Promises in Next 15/16:
   `{ params: Promise.resolve({ id: 'x' }) }`.
5. Mock auth wrappers (`requireAuth`, `requireAdmin`, `logAuditAction`) to
   pass through; authentication coverage belongs in dedicated auth tests.
6. Add component tests as `*.component.test.tsx` under `__tests__/components`
   so the node suite does not try to render them.
7. Keep fixtures fictional and idempotent; use `*.invalid` emails.

## CI

`.github/workflows/ci-cd.yml` triggers on every push to every branch and on
every pull request. Jobs call the same scripts used locally:

- `static` — `test:static`, `test:audit` (report-only).
- `unit` — `test:coverage`, coverage artifact.
- `database` — `test:db`, `test:checkout-db` against a Postgres 16 service.
- `build-smoke` — `test:build`, `test:smoke`, `test:http`.
- `e2e` — `test:e2e` with Playwright Chromium, report artifacts on failure.
- `all-green` — required aggregate check for branch protection.

`visual-review.yml` runs the responsive screenshot audit on every push and
pull request. `production-public-health.yml` stays schedule-only because it
probes the live public site, not a commit.

## Troubleshooting

- **`Refusing to run database suites`** — `TEST_DATABASE_URL` must point at
  `localhost/freshpick_test`. Start Docker with `npm run db:up`.
- **`psql: command not found`** — install the PostgreSQL client or use the
  Docker fallback (local only).
- **Port 3100 busy** — set `TEST_APP_PORT` to a free port; the orchestrator and
  Playwright config both read it.
- **Playwright browser missing** — `npx playwright install --with-deps chromium`.
- **Visual seed duplicate key** — the visual seed creates fixtures rather than
  upserting; reset the database (`npm run test:db` after a fresh volume) or
  use the Playwright E2E fixtures, which are idempotent.
- **Coverage thresholds** — not enabled yet; Phase 0 baseline must be measured
  before ratcheting in `jest.config.json`.

## Growth browser suite (current iteration)

The discovery-first growth journeys use seeded, fictional fixtures and
pre-authenticated storage states:

- `e2e/auth.setup.ts` signs in the fixture roles once and writes
  `e2e/.auth/*.json` (ignored by git).
- `e2e/growth-requests.spec.ts` covers request creation, multi-business
  requests, field/date/quantity/budget boundaries, quotas and expiry,
  self-requests, wholesale MOQ and lead-time rules, quotation selection,
  stale-quote conflicts, quote revisions, the full private lead lifecycle,
  comparison limits, rate limiting, closing, cross-account isolation and
  business privacy boundaries.
- `e2e/growth-claims-trade.spec.ts` covers claim resubmission, idempotency,
  verified-claim and private-prospect blocking, trade filters, unpriced
  listings, pagination, wholesale requests, free-plan publishing, the
  free-plan listing limit and expired-plan fallback.
- `e2e/admin-growth.spec.ts` covers admin authorization (including business
  roles), claim review and audit logging, confirmation and stale-version
  guards, plan entitlements, moderation, blocked-owner republishing and the
  duplicate-claim concurrency guard.

Run them through the orchestrator so the test database is migrated, seeded and
the production server is built first:

```bash
npm run test:e2e
```

`E2E-GA-05` verifies one of two pending claims for the same prospect and
requires the second review to fail. The admin transaction refuses a second
`verified` row, and `business_claims_one_verified` rejects the race.
`scripts/verify-growth-integrity.cjs` asserts that constraint under concurrent
updates. Keep the browser assertion.

`E2E-GC-15` requires consecutive `/trade` pages to show different listings.
The page loads 25 rows and renders 24; the extra row only decides whether
Next is offered, and the next page skips by that same 24. A repeated heading
is a regression.

## Known follow-ups

- Coverage thresholds and audit gating are intentionally not enabled in this
  pass; measure the baseline first, then ratchet.
- Playwright visual snapshot baselines are not yet generated. The existing
  visual scripts capture screenshots for human review; automated pixel diffs
  are the next step. Baselines can be produced locally with
  `VISUAL_SNAPSHOTS=1 npx playwright test e2e/visual.spec.ts --update-snapshots`,
  and CI should fail on differences (use `--fail-on-diff` / `continue-on-error` as needed).
- Orphan scripts (`scripts/test-recurrence.ts`, `scripts/test-upload-fix.js`)
  are not assertions and are not wired into `test:all` yet. Decision pending:
  port their cases into Jest or remove them.
