ALTER TABLE "subscribers" ADD COLUMN "newsletterConfirmedAt" TIMESTAMP(3);
CREATE TABLE "newsletter_confirmations" (
 "email" TEXT PRIMARY KEY, "tokenHash" TEXT NOT NULL UNIQUE, "source" "SubscriberSource" NOT NULL,
 "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "newsletter_editions" (
 "id" TEXT PRIMARY KEY, "subject" TEXT NOT NULL, "title" TEXT NOT NULL, "preheader" TEXT NOT NULL,
 "intro" TEXT NOT NULL, "blocks" JSONB NOT NULL, "status" TEXT NOT NULL DEFAULT 'draft',
 "createdBy" TEXT NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "queuedAt" TIMESTAMP(3), CHECK ("status" IN ('draft','queued','completed'))
);
CREATE INDEX "newsletter_editions_status_createdAt_idx" ON "newsletter_editions"("status","createdAt");
CREATE TABLE "newsletter_deliveries" (
 "id" TEXT PRIMARY KEY, "editionId" TEXT NOT NULL REFERENCES "newsletter_editions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "subscriberId" TEXT NOT NULL, "subscriptionVersion" INTEGER NOT NULL, "status" TEXT NOT NULL DEFAULT 'pending',
 "providerId" TEXT, "attemptedAt" TIMESTAMP(3), "sentAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE ("editionId","subscriberId"), CHECK ("status" IN ('pending','sending','sent','skipped','needs_review'))
);
CREATE INDEX "newsletter_deliveries_editionId_status_idx" ON "newsletter_deliveries"("editionId","status");
ALTER TABLE "newsletter_confirmations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_editions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "newsletter_deliveries" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "newsletter_confirmations","newsletter_editions","newsletter_deliveries" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON "newsletter_confirmations","newsletter_editions","newsletter_deliveries" FROM anon'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON "newsletter_confirmations","newsletter_editions","newsletter_deliveries" FROM authenticated'; END IF;
END $$;
