ALTER TABLE "maker_items" ADD COLUMN "netGrams" INTEGER,
  ADD CONSTRAINT "maker_items_positive_net_weight" CHECK ("netGrams" BETWEEN 1 AND 1000000);
ALTER TABLE "suppliers" ADD COLUMN "sponsoredFrom" TIMESTAMP(3),
  ADD COLUMN "sponsoredUntil" TIMESTAMP(3),
  ADD CONSTRAINT "supplier_sponsorship_dates" CHECK (
    ("sponsoredFrom" IS NULL AND "sponsoredUntil" IS NULL) OR
    ("sponsoredFrom" IS NOT NULL AND "sponsoredUntil" IS NOT NULL AND "sponsoredFrom" < "sponsoredUntil")
  );
CREATE INDEX "suppliers_sponsoredUntil_idx" ON "suppliers"("sponsoredUntil");
