BEGIN;
ALTER TABLE "discovery_content" DROP CONSTRAINT "discovery_content_kind_check",
 ADD CONSTRAINT "discovery_content_kind_check" CHECK ("kind" IN ('dish','tradition','event','guide','ingredient'));
COMMIT;
