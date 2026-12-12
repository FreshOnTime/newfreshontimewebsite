CREATE TABLE "saved_discoveries" (
 "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "href" TEXT NOT NULL, "title" TEXT NOT NULL, "kind" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "saved_discoveries_pkey" PRIMARY KEY ("userId","href"),
 CONSTRAINT "saved_discoveries_bounds" CHECK (char_length("href") BETWEEN 1 AND 500 AND char_length("title") BETWEEN 1 AND 200 AND char_length("kind") BETWEEN 1 AND 80)
);
CREATE INDEX "saved_discoveries_userId_createdAt_idx" ON "saved_discoveries"("userId","createdAt");
ALTER TABLE "saved_discoveries" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "saved_discoveries" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN EXECUTE 'REVOKE ALL ON "saved_discoveries" FROM anon'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN EXECUTE 'REVOKE ALL ON "saved_discoveries" FROM authenticated'; END IF;
END $$;
