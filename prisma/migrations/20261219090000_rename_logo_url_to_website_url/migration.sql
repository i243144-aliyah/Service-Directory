-- Preserve existing values while renaming the field to a service website.
ALTER TABLE "Service" RENAME COLUMN "logoUrl" TO "websiteUrl";
