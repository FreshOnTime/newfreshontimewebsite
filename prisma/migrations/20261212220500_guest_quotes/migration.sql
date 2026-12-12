BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TABLE "quote_inboxes" (
 "id" TEXT PRIMARY KEY, "email" VARCHAR(254) NOT NULL UNIQUE,
 "challenge" TEXT UNIQUE, "verifier" TEXT, "expiresAt" TIMESTAMP(3),
 "attempts" INTEGER NOT NULL DEFAULT 0,
 "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "sessionHash" TEXT UNIQUE, "sessionUntil" TIMESTAMP(3)
);
CREATE INDEX "quote_inboxes_issuedAt_idx" ON "quote_inboxes"("issuedAt");
ALTER TABLE "quote_inboxes" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "quote_inboxes" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON "quote_inboxes" FROM anon; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON "quote_inboxes" FROM authenticated; END IF;
END $$;
ALTER TABLE "food_requests"
 ALTER COLUMN "userId" DROP NOT NULL,
 ADD COLUMN "inboxId" TEXT REFERENCES "quote_inboxes"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 ADD COLUMN "batchId" TEXT,
 ADD CONSTRAINT food_request_single_owner CHECK (
 ("userId" IS NOT NULL AND "inboxId" IS NULL AND "batchId" IS NULL) OR
 ("userId" IS NULL AND "inboxId" IS NOT NULL AND "batchId" IS NOT NULL)
 );
CREATE UNIQUE INDEX "food_requests_inboxId_batchId_supplierId_key" ON "food_requests"("inboxId","batchId","supplierId");
CREATE INDEX "food_requests_inboxId_createdAt_idx" ON "food_requests"("inboxId","createdAt");
COMMIT;
