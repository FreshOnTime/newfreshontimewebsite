CREATE TABLE "market_price_reports" (
 "id" TEXT PRIMARY KEY, "provider" TEXT NOT NULL CHECK ("provider" IN ('CBSL','HARTI','DCS')),
 "sourceUrl" TEXT NOT NULL CHECK ("sourceUrl" LIKE 'https://%'), "reportDate" DATE NOT NULL,
 "fingerprint" TEXT NOT NULL UNIQUE, "importedBy" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "publishedAt" TIMESTAMP(3), "reviewedBy" TEXT, "withdrawnAt" TIMESTAMP(3), "withdrawalReason" TEXT,
 CHECK (("publishedAt" IS NULL AND "reviewedBy" IS NULL) OR ("publishedAt" IS NOT NULL AND "reviewedBy" IS NOT NULL)),
 CHECK ("withdrawnAt" IS NULL OR ("publishedAt" IS NOT NULL AND length(trim(coalesce("withdrawalReason",''))) > 0))
);
CREATE INDEX "market_price_reports_publishedAt_withdrawnAt_reportDate_idx" ON "market_price_reports" ("publishedAt","withdrawnAt","reportDate");
CREATE TABLE "market_price_observations" (
 "id" TEXT PRIMARY KEY, "reportId" TEXT NOT NULL REFERENCES "market_price_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "observedOn" DATE NOT NULL, "market" TEXT NOT NULL, "commodity" TEXT NOT NULL, "variety" TEXT NOT NULL, "unit" TEXT NOT NULL,
 "basis" TEXT NOT NULL CHECK ("basis" IN ('retail','wholesale')), "priceLkr" DECIMAL(12,2) NOT NULL CHECK ("priceLkr" > 0)
);
CREATE UNIQUE INDEX "market_price_observation_identity" ON "market_price_observations" ("reportId","observedOn","market","commodity","variety","unit","basis");
CREATE INDEX "market_price_observations_commodity_observedOn_idx" ON "market_price_observations" ("commodity","observedOn");
ALTER TABLE "market_price_reports" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "market_price_observations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "market_price_reports","market_price_observations" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON TABLE "market_price_reports","market_price_observations" FROM anon'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON TABLE "market_price_reports","market_price_observations" FROM authenticated'; END IF;
END $$;

-- Only one active published snapshot of a given source report; corrected drafts remain auditable.
CREATE UNIQUE INDEX market_price_active_report_identity ON "market_price_reports" ("provider","sourceUrl","reportDate") WHERE "publishedAt" IS NOT NULL AND "withdrawnAt" IS NULL;
