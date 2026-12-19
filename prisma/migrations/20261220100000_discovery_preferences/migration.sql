CREATE TABLE "food_preferences" (
  "userId" TEXT PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "town" VARCHAR(100) NOT NULL,
  "kinds" TEXT[] NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
ALTER TABLE "food_preferences" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "food_preferences" FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON "food_preferences" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON "food_preferences" FROM authenticated; END IF;
END $$;
ALTER TABLE "discovery_events" ADD COLUMN "dailySession" TEXT;
