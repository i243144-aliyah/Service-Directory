CREATE TYPE "ContactType" AS ENUM ('CELL', 'PTCL');
DROP TABLE "PrivateContact";
CREATE TABLE "UserContact" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "type" "ContactType" NOT NULL,
  "number" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserContact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "UserContact_userId_idx" ON "UserContact"("userId");
CREATE UNIQUE INDEX "UserContact_userId_type_number_key" ON "UserContact"("userId", "type", "number");
ALTER TABLE "UserContact" ADD CONSTRAINT "UserContact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;