-- CreateTable
CREATE TABLE "food_passports" (
    "userId" TEXT NOT NULL,
    "entries" JSONB NOT NULL,
    "version" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "food_passports_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "collection_votes" (
    "collectionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "href" TEXT NOT NULL,

    CONSTRAINT "collection_votes_pkey" PRIMARY KEY ("collectionId","userId")
);

-- CreateIndex
CREATE INDEX "collection_votes_userId_idx" ON "collection_votes"("userId");

-- AddForeignKey
ALTER TABLE "food_passports" ADD CONSTRAINT "food_passports_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_votes" ADD CONSTRAINT "collection_votes_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "discovery_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_votes" ADD CONSTRAINT "collection_votes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
