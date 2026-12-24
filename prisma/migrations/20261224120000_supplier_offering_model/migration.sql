-- Additive. Existing businesses become 'both', which preserves today's behaviour exactly.
ALTER TABLE "suppliers" ADD COLUMN "offeringModel" TEXT NOT NULL DEFAULT 'both',
  ADD CONSTRAINT "suppliers_offering_model" CHECK ("offeringModel" IN ('products', 'services', 'both'));
