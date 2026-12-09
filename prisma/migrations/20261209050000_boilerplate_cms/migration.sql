-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'EDITOR');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- AlterEnum
ALTER TYPE "MediaStatus" ADD VALUE 'DELETING';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'EDITOR';

-- AlterTable
ALTER TABLE "Site" ADD COLUMN     "publicMediaIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "publicSnapshot" JSONB,
ADD COLUMN     "publishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ContentDocument" ADD COLUMN     "publishedRevisionId" UUID,
ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
ALTER COLUMN "slug" SET DATA TYPE VARCHAR(160);

-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "alt" VARCHAR(500) NOT NULL DEFAULT '',
    "status" "MediaStatus" NOT NULL DEFAULT 'UPLOADING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_usage" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "ownerType" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,

    CONSTRAINT "media_usage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "description" JSONB NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "priceLabel" VARCHAR(80) NOT NULL DEFAULT '',
    "price" INTEGER,
    "discount" INTEGER NOT NULL DEFAULT 0,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedSnapshot" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_image" (
    "productId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "product_image_pkey" PRIMARY KEY ("productId","mediaId")
);

-- CreateTable
CREATE TABLE "review" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "reviewerName" VARCHAR(100) NOT NULL,
    "rating" INTEGER NOT NULL,
    "content" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog" (
    "id" TEXT NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "summary" VARCHAR(500) NOT NULL,
    "seoTitle" VARCHAR(160) NOT NULL DEFAULT '',
    "seoDescription" VARCHAR(320) NOT NULL DEFAULT '',
    "content" JSONB NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "coverId" TEXT,
    "publishedAt" TIMESTAMP(3),
    "publishedSnapshot" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "authorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_settings" (
    "id" TEXT NOT NULL DEFAULT 'contact',
    "email" VARCHAR(254) NOT NULL DEFAULT '',
    "phone" VARCHAR(40) NOT NULL DEFAULT '',
    "address" VARCHAR(1000) NOT NULL DEFAULT '',
    "mapEmbedUrl" VARCHAR(8192) NOT NULL DEFAULT '',
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contact_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_message" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "company" VARCHAR(160) NOT NULL DEFAULT '',
    "email" VARCHAR(254) NOT NULL,
    "message" VARCHAR(5000) NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "about_page" (
    "id" TEXT NOT NULL DEFAULT 'about',
    "content" JSONB NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedSnapshot" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "about_page_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "name" VARCHAR(100) NOT NULL DEFAULT 'Arusa',
    "language" VARCHAR(5) NOT NULL DEFAULT 'id',
    "theme" VARCHAR(20) NOT NULL DEFAULT 'arusa',
    "marketplaceEnabled" BOOLEAN NOT NULL DEFAULT false,
    "blogShowIndex" BOOLEAN NOT NULL DEFAULT true,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'IDR',
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_objectKey_key" ON "media"("objectKey");

-- CreateIndex
CREATE INDEX "media_createdAt_id_idx" ON "media"("createdAt", "id");

-- CreateIndex
CREATE INDEX "media_usage_ownerType_ownerId_idx" ON "media_usage"("ownerType", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "media_usage_mediaId_ownerType_ownerId_key" ON "media_usage"("mediaId", "ownerType", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "product_slug_key" ON "product"("slug");

-- CreateIndex
CREATE INDEX "product_status_category_createdAt_idx" ON "product"("status", "category", "createdAt");

-- CreateIndex
CREATE INDEX "product_image_mediaId_idx" ON "product_image"("mediaId");

-- CreateIndex
CREATE INDEX "review_productId_createdAt_idx" ON "review"("productId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "blog_slug_key" ON "blog"("slug");

-- CreateIndex
CREATE INDEX "blog_status_publishedAt_id_idx" ON "blog"("status", "publishedAt", "id");

-- CreateIndex
CREATE INDEX "blog_coverId_idx" ON "blog"("coverId");

-- CreateIndex
CREATE INDEX "blog_authorId_idx" ON "blog"("authorId");

-- CreateIndex
CREATE INDEX "contact_message_createdAt_id_idx" ON "contact_message"("createdAt", "id");

-- CreateIndex
CREATE INDEX "contact_message_readAt_createdAt_idx" ON "contact_message"("readAt", "createdAt");

-- AddForeignKey
ALTER TABLE "ContentDocument" ADD CONSTRAINT "ContentDocument_id_publishedRevisionId_fkey" FOREIGN KEY ("id", "publishedRevisionId") REFERENCES "ContentRevision"("documentId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "media_usage" ADD CONSTRAINT "media_usage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_image" ADD CONSTRAINT "product_image_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review" ADD CONSTRAINT "review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog" ADD CONSTRAINT "blog_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blog" ADD CONSTRAINT "blog_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Preserve current access and published content. Existing tables/files are not dropped.
UPDATE "User" u SET "role" = 'ADMIN', "isActive" = true
FROM "AdminMembership" a WHERE a."userId" = u.id AND a.active = true AND a.role = 'ADMIN';

UPDATE "ContentDocument" d SET "publishedRevisionId" = rr."revisionId", status = 'PUBLISHED'
FROM "ReleaseRevision" rr JOIN "Site" s ON s."publishedReleaseId" = rr."releaseId"
WHERE rr."documentId" = d.id AND s.id = 'arusa';

UPDATE "Site" s SET "publicSnapshot" = r.snapshot, "publicMediaIds" = r."publicMediaIds", "publishedAt" = r."sealedAt"
FROM "ContentRelease" r WHERE r.id = s."publishedReleaseId" AND r."sealedAt" IS NOT NULL;

INSERT INTO "Site" (id, version, "publicMediaIds") VALUES ('arusa', 0, ARRAY[]::TEXT[]) ON CONFLICT (id) DO NOTHING;

ALTER TABLE product ADD CONSTRAINT product_price_valid CHECK (price IS NULL OR price BETWEEN 0 AND 2000000000), ADD CONSTRAINT product_discount_valid CHECK (discount BETWEEN 0 AND 100);
ALTER TABLE review ADD CONSTRAINT review_rating_range CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE site_settings ADD CONSTRAINT site_currency_valid CHECK (currency IN ('IDR','USD','EUR','SGD','MYR','AUD','GBP','JPY'));
