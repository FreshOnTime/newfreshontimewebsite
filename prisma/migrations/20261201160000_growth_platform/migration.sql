ALTER TABLE "discovery_notification_preferences" ADD COLUMN "digestSince" TIMESTAMP(3);
CREATE TABLE "discovery_events" (
 "id" TEXT PRIMARY KEY, "supplierId" TEXT NOT NULL REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "itemId" TEXT REFERENCES "maker_items"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "kind" TEXT NOT NULL CHECK ("kind" IN ('profile_view','item_view','contact_click')),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "discovery_events_supplierId_createdAt_idx" ON "discovery_events"("supplierId","createdAt");
CREATE INDEX "discovery_events_kind_createdAt_idx" ON "discovery_events"("kind","createdAt");
CREATE INDEX "discovery_events_itemId_createdAt_idx" ON "discovery_events"("itemId","createdAt");
CREATE TABLE "food_requests" (
 "id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "supplierId" TEXT NOT NULL REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "title" TEXT NOT NULL, "requirement" TEXT NOT NULL, "kind" TEXT NOT NULL CHECK ("kind" IN ('custom','wholesale')),
 "quantity" INTEGER NOT NULL CHECK ("quantity">0), "budget" INTEGER CHECK ("budget">0),
 "neededBy" TIMESTAMP(3) NOT NULL, "status" TEXT NOT NULL DEFAULT 'open' CHECK ("status" IN ('open','quoted','selected','closed')),
 "quoteAmount" INTEGER CHECK ("quoteAmount">0), "quoteTerms" TEXT, "quotedAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "food_requests_userId_createdAt_idx" ON "food_requests"("userId","createdAt");
CREATE INDEX "food_requests_supplierId_status_createdAt_idx" ON "food_requests"("supplierId","status","createdAt");
CREATE TABLE "business_claims" (
 "id" TEXT PRIMARY KEY, "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "prospectId" TEXT NOT NULL REFERENCES "discovery_prospects"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "evidence" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending','verified','rejected')),
 "reviewNotes" TEXT NOT NULL DEFAULT '', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 UNIQUE ("userId","prospectId")
);
CREATE UNIQUE INDEX "business_claims_one_verified" ON "business_claims"("prospectId") WHERE "status"='verified';
CREATE INDEX "business_claims_status_createdAt_idx" ON "business_claims"("status","createdAt");
CREATE TABLE "wholesale_listings" (
 "itemId" TEXT PRIMARY KEY REFERENCES "maker_items"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "moq" INTEGER NOT NULL CHECK ("moq">0), "unit" TEXT NOT NULL,
 "unitPrice" INTEGER CHECK ("unitPrice">0), "leadDays" INTEGER NOT NULL CHECK ("leadDays">=0), "terms" TEXT NOT NULL,
 "published" BOOLEAN NOT NULL DEFAULT false, "blocked" BOOLEAN NOT NULL DEFAULT false,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "wholesale_listings_published_createdAt_idx" ON "wholesale_listings"("published","createdAt");
CREATE TABLE "growth_plans" (
 "supplierId" TEXT PRIMARY KEY REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "tier" TEXT NOT NULL DEFAULT 'free' CHECK ("tier" IN ('free','growth','trade')),
 "expiresAt" TIMESTAMP(3), "updatedAt" TIMESTAMP(3) NOT NULL
);
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['discovery_events','food_requests','business_claims','wholesale_listings','growth_plans'] LOOP
  EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON %I FROM PUBLIC',t);
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE format('REVOKE ALL ON %I FROM anon',t); END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE format('REVOKE ALL ON %I FROM authenticated',t); END IF;
 END LOOP;
END $$;
