CREATE TABLE "discovery_notification_preferences" (
 "userId" TEXT PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "productsSince" TIMESTAMP(3), "articlesSince" TIMESTAMP(3), "batchesSince" TIMESTAMP(3),
 "updatedAt" TIMESTAMP(3) NOT NULL
);
ALTER TABLE "discovery_notification_preferences" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "discovery_notification_preferences" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON "discovery_notification_preferences" FROM anon'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON "discovery_notification_preferences" FROM authenticated'; END IF;
END $$;
