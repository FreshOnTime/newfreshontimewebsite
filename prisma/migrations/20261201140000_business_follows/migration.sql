CREATE TABLE "business_follows" (
 "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "supplierId" TEXT NOT NULL REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "business_follows_pkey" PRIMARY KEY ("userId","supplierId")
);
CREATE INDEX "business_follows_supplierId_idx" ON "business_follows"("supplierId");
CREATE INDEX "business_follows_userId_createdAt_idx" ON "business_follows"("userId","createdAt");
ALTER TABLE "business_follows" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "business_follows" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON "business_follows" FROM anon'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON "business_follows" FROM authenticated'; END IF;
END $$;
