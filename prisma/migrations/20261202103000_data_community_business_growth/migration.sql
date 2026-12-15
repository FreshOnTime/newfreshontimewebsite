-- Additive only; no historical data or ownership is deleted.
ALTER TABLE "discovery_prospects" ADD COLUMN "canonicalSupplierId" TEXT;
ALTER TABLE "discovery_prospects" ADD CONSTRAINT "discovery_prospects_canonicalSupplierId_fkey" FOREIGN KEY ("canonicalSupplierId") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "discovery_prospects_canonicalSupplierId_idx" ON "discovery_prospects"("canonicalSupplierId");
ALTER TABLE "maker_items" ADD COLUMN "firstPublishedAt" TIMESTAMP(3);
-- Historical first-publication dates are unknown. Preserve the existing creation-date approximation.
UPDATE "maker_items" SET "firstPublishedAt"="createdAt" WHERE "published" AND NOT "moderationBlocked";
CREATE INDEX "maker_items_published_firstPublishedAt_idx" ON "maker_items"("published","firstPublishedAt");
CREATE FUNCTION freshpick_first_publication() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW."published" AND NOT NEW."moderationBlocked" THEN NEW."firstPublishedAt" := CURRENT_TIMESTAMP; ELSE NEW."firstPublishedAt" := NULL; END IF;
 ELSE
  NEW."firstPublishedAt" := OLD."firstPublishedAt";
  IF NEW."firstPublishedAt" IS NULL AND NEW."published" AND NOT NEW."moderationBlocked" THEN NEW."firstPublishedAt" := CURRENT_TIMESTAMP; END IF;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION freshpick_first_publication() FROM PUBLIC;
CREATE TRIGGER freshpick_maker_publication BEFORE INSERT OR UPDATE ON "maker_items" FOR EACH ROW EXECUTE FUNCTION freshpick_first_publication();
CREATE TABLE "business_request_leads" (
 "requestId" TEXT PRIMARY KEY REFERENCES "food_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "stage" TEXT NOT NULL DEFAULT 'new' CHECK ("stage" IN ('new','contacted','won','lost')),
 "notes" TEXT NOT NULL DEFAULT '' CHECK (char_length("notes")<=2000),
 "followUpAt" TIMESTAMP(3),
 "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE TABLE "discovery_collections" (
 "id" TEXT PRIMARY KEY,
 "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "title" TEXT NOT NULL CHECK (char_length("title") BETWEEN 1 AND 80),
 "hrefs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[] CHECK (cardinality("hrefs")<=50),
 "shareToken" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "discovery_collections_shareToken_key" ON "discovery_collections"("shareToken");
CREATE INDEX "discovery_collections_userId_createdAt_idx" ON "discovery_collections"("userId","createdAt");
ALTER TABLE "business_request_leads" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "discovery_collections" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "business_request_leads", "discovery_collections" FROM PUBLIC;
DO $$ DECLARE r TEXT; BEGIN
 FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role') LOOP
  EXECUTE format('REVOKE ALL ON TABLE %I.business_request_leads, %I.discovery_collections FROM %I',current_schema(),current_schema(),r);
 END LOOP;
END $$;

ALTER TABLE "maker_items" ADD COLUMN "dietaryTags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "maker_items" ADD CONSTRAINT "maker_items_dietary_tags" CHECK ("dietaryTags" <@ ARRAY['vegetarian','vegan','eggless']::TEXT[] AND cardinality("dietaryTags")<=3);
