-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "cell" TEXT,
ADD COLUMN     "ptcl" TEXT,
ADD COLUMN     "whatsapp" TEXT,
ALTER COLUMN "categoryId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Branch" ADD COLUMN     "cell" TEXT,
ADD COLUMN     "ptcl" TEXT,
ADD COLUMN     "whatsapp" TEXT;

-- CreateIndex
CREATE INDEX "Service_name_idx" ON "Service"("name");

-- Backfill service-scoped cell/helpline values. If both keys exist, the
-- seeded helpline_number takes precedence; cellno fills rows still NULL.
UPDATE "Service" AS s
SET "cell" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."serviceId" = s."id"
  AND v."branchId" IS NULL
  AND a."key" = 'helpline_number'
  AND a."scope" = 'service'
  AND s."cell" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

UPDATE "Service" AS s
SET "cell" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."serviceId" = s."id"
  AND v."branchId" IS NULL
  AND a."key" = 'cellno'
  AND a."scope" = 'service'
  AND s."cell" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

-- Backfill branch-scoped cell values.
UPDATE "Branch" AS b
SET "cell" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."branchId" = b."id"
  AND v."serviceId" IS NULL
  AND a."key" = 'branch_phone'
  AND a."scope" = 'branch'
  AND b."cell" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

UPDATE "Branch" AS b
SET "cell" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."branchId" = b."id"
  AND v."serviceId" IS NULL
  AND a."key" = 'cellno'
  AND a."scope" = 'branch'
  AND b."cell" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

-- Backfill PTCL and WhatsApp values into the matching scope's fixed column.
UPDATE "Service" AS s
SET "ptcl" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."serviceId" = s."id"
  AND v."branchId" IS NULL
  AND a."key" = 'ptcl'
  AND a."scope" = 'service'
  AND s."ptcl" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

UPDATE "Branch" AS b
SET "ptcl" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."branchId" = b."id"
  AND v."serviceId" IS NULL
  AND a."key" = 'ptcl'
  AND a."scope" = 'branch'
  AND b."ptcl" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

UPDATE "Service" AS s
SET "whatsapp" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."serviceId" = s."id"
  AND v."branchId" IS NULL
  AND a."key" = 'whatsapp'
  AND a."scope" = 'service'
  AND s."whatsapp" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';

UPDATE "Branch" AS b
SET "whatsapp" = regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g')
FROM "ServiceAttributeValue" AS v
JOIN "AttributeDefinition" AS a ON a."id" = v."attributeId"
WHERE v."branchId" = b."id"
  AND v."serviceId" IS NULL
  AND a."key" = 'whatsapp'
  AND a."scope" = 'branch'
  AND b."whatsapp" IS NULL
  AND regexp_replace(v."value", '^[[:space:]]+|[[:space:]]+$', '', 'g') <> '';
