-- Claimable listings, WhatsApp orders/bookings/questions, and listing analytics.
-- Additive only: no existing row changes meaning.

ALTER TABLE "suppliers"
  ADD COLUMN "requestOptions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "requestNoticeHours" INTEGER NOT NULL DEFAULT 0,
  ADD CONSTRAINT "suppliers_request_options" CHECK ("requestOptions" <@ ARRAY['orders','bookings','questions']::TEXT[]),
  ADD CONSTRAINT "suppliers_request_notice" CHECK ("requestNoticeHours" BETWEEN 0 AND 720);

ALTER TABLE "discovery_prospects"
  ADD COLUMN "labels" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "seedKey" TEXT,
  ADD COLUMN "whatsapp" TEXT,
  ADD COLUMN "requestOptions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "claimLinkId" TEXT,
  ADD COLUMN "claimLinkExpiresAt" TIMESTAMP(3),
  ADD COLUMN "messagedAt" TIMESTAMP(3),
  ADD COLUMN "respondedAt" TIMESTAMP(3),
  ADD COLUMN "ownerResponse" TEXT,
  ADD COLUMN "ownerSubmission" JSONB,
  ADD COLUMN "consentedAt" TIMESTAMP(3),
  ADD COLUMN "needsReview" BOOLEAN NOT NULL DEFAULT false,
  ADD CONSTRAINT "discovery_prospects_request_options" CHECK ("requestOptions" <@ ARRAY['orders','bookings','questions']::TEXT[]),
  ADD CONSTRAINT "discovery_prospects_owner_response" CHECK ("ownerResponse" IN ('claim','publish','changes','declined'));

CREATE UNIQUE INDEX "discovery_prospects_seedKey_key" ON "discovery_prospects"("seedKey");
CREATE UNIQUE INDEX "discovery_prospects_claimLinkId_key" ON "discovery_prospects"("claimLinkId");

ALTER TABLE "business_claims"
  ADD COLUMN "source" TEXT NOT NULL DEFAULT 'form',
  ADD COLUMN "details" JSONB,
  ADD CONSTRAINT "business_claims_source" CHECK ("source" IN ('link','public','form'));

ALTER TABLE "discovery_events" ALTER COLUMN "supplierId" DROP NOT NULL;
ALTER TABLE "discovery_events"
  ADD COLUMN "prospectId" TEXT,
  ADD CONSTRAINT "discovery_events_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "discovery_prospects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "discovery_events_target" CHECK ("supplierId" IS NOT NULL OR "prospectId" IS NOT NULL);
CREATE INDEX "discovery_events_prospectId_createdAt_idx" ON "discovery_events"("prospectId","createdAt");

CREATE TABLE "customer_requests" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "reference" TEXT NOT NULL,
  "type" TEXT NOT NULL CHECK ("type" IN ('order','booking','question')),
  "status" TEXT NOT NULL DEFAULT 'new' CHECK ("status" IN ('new','confirmed','declined','completed')),
  "confirmedAt" TIMESTAMP(3),
  "supplierId" TEXT REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "prospectId" TEXT REFERENCES "discovery_prospects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "customerName" TEXT,
  "neededAt" TIMESTAMP(3),
  "details" JSONB NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "customer_requests_target" CHECK ("supplierId" IS NOT NULL OR "prospectId" IS NOT NULL)
);
CREATE UNIQUE INDEX "customer_requests_reference_key" ON "customer_requests"("reference");
CREATE INDEX "customer_requests_supplierId_createdAt_idx" ON "customer_requests"("supplierId","createdAt");
CREATE INDEX "customer_requests_prospectId_createdAt_idx" ON "customer_requests"("prospectId","createdAt");
CREATE INDEX "customer_requests_createdAt_idx" ON "customer_requests"("createdAt");

-- Names and notes are private. The application connects as the table owner.
ALTER TABLE "customer_requests" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "customer_requests" FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON TABLE "customer_requests" FROM anon'; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON TABLE "customer_requests" FROM authenticated'; END IF;
END $$;
