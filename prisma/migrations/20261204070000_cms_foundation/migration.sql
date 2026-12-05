-- CreateEnum
CREATE TYPE "ContentKind" AS ENUM ('SITE', 'HOME', 'PRODUCT', 'LOOKBOOK', 'STORY');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "StorageDriver" AS ENUM ('LOCAL', 'S3');

-- CreateEnum
CREATE TYPE "MediaStatus" AS ENUM ('UPLOADING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('DOCUMENT_CREATED', 'DRAFT_SAVED', 'DOCUMENT_ARCHIVED', 'MEDIA_READY', 'MEDIA_ARCHIVED', 'SITE_PUBLISHED', 'SITE_ROLLED_BACK');

-- CreateTable
CREATE TABLE "Site" (
    "id" TEXT NOT NULL DEFAULT 'arusa',
    "version" INTEGER NOT NULL DEFAULT 0,
    "publishedReleaseId" UUID,

    CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentDocument" (
    "id" UUID NOT NULL,
    "kind" "ContentKind" NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "legacyKey" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "draftRevisionId" UUID,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentRevision" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "payload" JSONB NOT NULL,
    "copyReviewed" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sealedAt" TIMESTAMP(3),

    CONSTRAINT "ContentRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionReference" (
    "id" UUID NOT NULL,
    "sourceRevisionId" UUID NOT NULL,
    "targetRevisionId" UUID NOT NULL,
    "fieldPath" VARCHAR(240) NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RevisionReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" UUID NOT NULL,
    "legacyKey" TEXT,
    "kind" "MediaKind" NOT NULL,
    "driver" "StorageDriver" NOT NULL,
    "status" "MediaStatus" NOT NULL DEFAULT 'UPLOADING',
    "stagingKey" TEXT,
    "storageKey" TEXT,
    "sourcePath" TEXT,
    "mimeType" TEXT,
    "bytes" INTEGER,
    "checksum" VARCHAR(64),
    "width" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "durationMs" INTEGER,
    "trustedSvg" BOOLEAN NOT NULL DEFAULT false,
    "archivedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionMediaUsage" (
    "id" UUID NOT NULL,
    "revisionId" UUID NOT NULL,
    "mediaId" UUID NOT NULL,
    "fieldPath" VARCHAR(240) NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RevisionMediaUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentRelease" (
    "id" UUID NOT NULL,
    "siteId" TEXT NOT NULL DEFAULT 'arusa',
    "version" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "siteRevisionId" UUID NOT NULL,
    "homeRevisionId" UUID NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sealedAt" TIMESTAMP(3),

    CONSTRAINT "ContentRelease_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReleaseRevision" (
    "id" UUID NOT NULL,
    "releaseId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "revisionId" UUID NOT NULL,

    CONSTRAINT "ReleaseRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" UUID NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "documentId" UUID,
    "mediaId" UUID,
    "releaseId" UUID,
    "summary" VARCHAR(500) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContentDocument_legacyKey_key" ON "ContentDocument"("legacyKey");

-- CreateIndex
CREATE UNIQUE INDEX "ContentDocument_kind_slug_key" ON "ContentDocument"("kind", "slug");

-- CreateIndex
CREATE INDEX "ContentRevision_createdById_idx" ON "ContentRevision"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "ContentRevision_documentId_id_key" ON "ContentRevision"("documentId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ContentRevision_documentId_revisionNumber_key" ON "ContentRevision"("documentId", "revisionNumber");

-- CreateIndex
CREATE INDEX "RevisionReference_targetRevisionId_idx" ON "RevisionReference"("targetRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "RevisionReference_sourceRevisionId_fieldPath_position_key" ON "RevisionReference"("sourceRevisionId", "fieldPath", "position");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_legacyKey_key" ON "MediaAsset"("legacyKey");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_stagingKey_key" ON "MediaAsset"("stagingKey");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON "MediaAsset"("storageKey");

-- CreateIndex
CREATE INDEX "MediaAsset_status_createdAt_idx" ON "MediaAsset"("status", "createdAt");

-- CreateIndex
CREATE INDEX "MediaAsset_createdById_idx" ON "MediaAsset"("createdById");

-- CreateIndex
CREATE INDEX "RevisionMediaUsage_mediaId_idx" ON "RevisionMediaUsage"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "RevisionMediaUsage_revisionId_fieldPath_position_key" ON "RevisionMediaUsage"("revisionId", "fieldPath", "position");

-- CreateIndex
CREATE INDEX "ContentRelease_createdById_idx" ON "ContentRelease"("createdById");

-- CreateIndex
CREATE UNIQUE INDEX "ContentRelease_siteId_id_key" ON "ContentRelease"("siteId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ContentRelease_siteId_version_key" ON "ContentRelease"("siteId", "version");

-- CreateIndex
CREATE INDEX "ReleaseRevision_documentId_revisionId_idx" ON "ReleaseRevision"("documentId", "revisionId");

-- CreateIndex
CREATE UNIQUE INDEX "ReleaseRevision_releaseId_documentId_key" ON "ReleaseRevision"("releaseId", "documentId");

-- CreateIndex
CREATE INDEX "AuditEvent_actorId_createdAt_idx" ON "AuditEvent"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditEvent_documentId_idx" ON "AuditEvent"("documentId");

-- CreateIndex
CREATE INDEX "AuditEvent_mediaId_idx" ON "AuditEvent"("mediaId");

-- CreateIndex
CREATE INDEX "AuditEvent_releaseId_idx" ON "AuditEvent"("releaseId");

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_id_publishedReleaseId_fkey" FOREIGN KEY ("id", "publishedReleaseId") REFERENCES "ContentRelease"("siteId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ContentDocument" ADD CONSTRAINT "ContentDocument_id_draftRevisionId_fkey" FOREIGN KEY ("id", "draftRevisionId") REFERENCES "ContentRevision"("documentId", "id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ContentRevision" ADD CONSTRAINT "ContentRevision_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ContentDocument"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "ContentRevision" ADD CONSTRAINT "ContentRevision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionReference" ADD CONSTRAINT "RevisionReference_sourceRevisionId_fkey" FOREIGN KEY ("sourceRevisionId") REFERENCES "ContentRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionReference" ADD CONSTRAINT "RevisionReference_targetRevisionId_fkey" FOREIGN KEY ("targetRevisionId") REFERENCES "ContentRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionMediaUsage" ADD CONSTRAINT "RevisionMediaUsage_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "ContentRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionMediaUsage" ADD CONSTRAINT "RevisionMediaUsage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentRelease" ADD CONSTRAINT "ContentRelease_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentRelease" ADD CONSTRAINT "ContentRelease_siteRevisionId_fkey" FOREIGN KEY ("siteRevisionId") REFERENCES "ContentRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentRelease" ADD CONSTRAINT "ContentRelease_homeRevisionId_fkey" FOREIGN KEY ("homeRevisionId") REFERENCES "ContentRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentRelease" ADD CONSTRAINT "ContentRelease_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseRevision" ADD CONSTRAINT "ReleaseRevision_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "ContentRelease"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReleaseRevision" ADD CONSTRAINT "ReleaseRevision_documentId_revisionId_fkey" FOREIGN KEY ("documentId", "revisionId") REFERENCES "ContentRevision"("documentId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ContentDocument"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES "ContentRelease"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CMS invariants not expressible in the Prisma schema.
ALTER TABLE "Site" ADD CONSTRAINT "Site_singleton" CHECK (id = 'arusa' AND version >= 0);
ALTER TABLE "ContentDocument" ADD CONSTRAINT "Document_fields" CHECK (version >= 0 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND ((kind = 'SITE' AND slug = 'site') OR (kind = 'HOME' AND slug = 'home') OR kind NOT IN ('SITE', 'HOME')));
CREATE UNIQUE INDEX "Document_singleton_kind" ON "ContentDocument" (kind) WHERE kind IN ('SITE', 'HOME');
ALTER TABLE "ContentRevision" ADD CONSTRAINT "Revision_fields" CHECK ("revisionNumber" > 0 AND "schemaVersion" = 1 AND jsonb_typeof(payload) = 'object' AND payload->'schemaVersion' = '1'::jsonb);
ALTER TABLE "ContentRelease" ADD CONSTRAINT "Release_fields" CHECK (version > 0 AND "schemaVersion" = 1 AND jsonb_typeof(snapshot) = 'object' AND snapshot->'schemaVersion' = '1'::jsonb);
ALTER TABLE "RevisionReference" ADD CONSTRAINT "Reference_fields" CHECK (position >= 0 AND length("fieldPath") > 0 AND "sourceRevisionId" <> "targetRevisionId");
ALTER TABLE "RevisionMediaUsage" ADD CONSTRAINT "Usage_fields" CHECK (position >= 0 AND length("fieldPath") > 0);
ALTER TABLE "MediaAsset" ADD CONSTRAINT "Media_dimensions" CHECK ((bytes IS NULL OR bytes > 0) AND (width IS NULL OR (width > 0 AND width <= 100000)) AND (height IS NULL OR (height > 0 AND height <= 100000)) AND ("durationMs" IS NULL OR "durationMs" > 0));
ALTER TABLE "MediaAsset" ADD CONSTRAINT "Ready_media_complete" CHECK (status <> 'READY' OR (
  "storageKey" IS NOT NULL AND length("storageKey") > 0 AND checksum IS NOT NULL AND checksum ~ '^[0-9a-f]{64}$' AND bytes IS NOT NULL AND width IS NOT NULL AND height IS NOT NULL AND "mimeType" IS NOT NULL AND
  ((kind = 'IMAGE' AND bytes <= 20971520 AND width * height <= 24000000 AND ("mimeType" IN ('image/jpeg','image/png','image/webp','image/avif') OR ("mimeType" = 'image/svg+xml' AND "trustedSvg"))) OR
   (kind = 'VIDEO' AND bytes <= 52428800 AND "mimeType" = 'video/mp4' AND "durationMs" IS NOT NULL AND "durationMs" <= 60000))
));

CREATE FUNCTION cms_immutable_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (to_jsonb(OLD)->>'sealedAt') IS NULL AND (to_jsonb(NEW)->>'sealedAt') IS NOT NULL AND (to_jsonb(OLD)-'sealedAt') = (to_jsonb(NEW)-'sealedAt') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'CMS snapshot is immutable' USING ERRCODE = '23514';
END $$;
CREATE TRIGGER cms_revision_immutable BEFORE UPDATE OR DELETE ON "ContentRevision" FOR EACH ROW EXECUTE FUNCTION cms_immutable_snapshot();
CREATE TRIGGER cms_release_immutable BEFORE UPDATE OR DELETE ON "ContentRelease" FOR EACH ROW EXECUTE FUNCTION cms_immutable_snapshot();
CREATE TRIGGER cms_audit_immutable BEFORE UPDATE OR DELETE ON "AuditEvent" FOR EACH ROW EXECUTE FUNCTION cms_immutable_snapshot();

CREATE FUNCTION cms_guard_revision_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent_id uuid; parent_sealed timestamp; parent_found boolean;
BEGIN
  IF TG_OP = 'DELETE' THEN parent_id := COALESCE(to_jsonb(OLD)->>'sourceRevisionId', to_jsonb(OLD)->>'revisionId')::uuid;
  ELSE parent_id := COALESCE(to_jsonb(NEW)->>'sourceRevisionId', to_jsonb(NEW)->>'revisionId')::uuid; END IF;
  IF TG_OP = 'UPDATE' AND COALESCE(to_jsonb(OLD)->>'sourceRevisionId', to_jsonb(OLD)->>'revisionId')::uuid <> parent_id THEN
    RAISE EXCEPTION 'Cannot move revision children' USING ERRCODE = '23514';
  END IF;
  SELECT "sealedAt" INTO parent_sealed FROM "ContentRevision" WHERE id = parent_id FOR UPDATE;
  parent_found := FOUND;
  IF parent_found AND parent_sealed IS NOT NULL THEN RAISE EXCEPTION 'Sealed revision references are immutable' USING ERRCODE = '23514'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_reference_guard BEFORE INSERT OR UPDATE OR DELETE ON "RevisionReference" FOR EACH ROW EXECUTE FUNCTION cms_guard_revision_children();
CREATE TRIGGER cms_media_usage_guard BEFORE INSERT OR UPDATE OR DELETE ON "RevisionMediaUsage" FOR EACH ROW EXECUTE FUNCTION cms_guard_revision_children();

CREATE FUNCTION cms_guard_release_children() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE parent_id uuid; parent_sealed timestamp;
BEGIN
  IF TG_OP = 'DELETE' THEN parent_id := OLD."releaseId"; ELSE parent_id := NEW."releaseId"; END IF;
  IF TG_OP = 'UPDATE' AND OLD."releaseId" <> NEW."releaseId" THEN RAISE EXCEPTION 'Cannot move release entries' USING ERRCODE = '23514'; END IF;
  SELECT "sealedAt" INTO parent_sealed FROM "ContentRelease" WHERE id = parent_id FOR UPDATE;
  IF FOUND AND parent_sealed IS NOT NULL THEN RAISE EXCEPTION 'Sealed release entries are immutable' USING ERRCODE = '23514'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_release_entries_guard BEFORE INSERT OR UPDATE OR DELETE ON "ReleaseRevision" FOR EACH ROW EXECUTE FUNCTION cms_guard_release_children();

CREATE FUNCTION cms_validate_seal() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."sealedAt" IS NOT NULL OR NEW."sealedAt" IS NULL THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'ContentRevision' THEN
    IF EXISTS (SELECT 1 FROM "RevisionReference" r JOIN "ContentRevision" t ON t.id = r."targetRevisionId" WHERE r."sourceRevisionId" = NEW.id AND t."sealedAt" IS NULL) THEN RAISE EXCEPTION 'References must target sealed revisions' USING ERRCODE = '23514'; END IF;
    IF EXISTS (SELECT 1 FROM "RevisionMediaUsage" u JOIN "MediaAsset" m ON m.id = u."mediaId" WHERE u."revisionId" = NEW.id AND (m.status <> 'READY' OR m."archivedAt" IS NOT NULL)) THEN RAISE EXCEPTION 'Revision media must be ready and active' USING ERRCODE = '23514'; END IF;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM "ContentRevision" r JOIN "ContentDocument" d ON d.id = r."documentId" WHERE r.id = NEW."siteRevisionId" AND d.kind = 'SITE') OR NOT EXISTS (SELECT 1 FROM "ContentRevision" r JOIN "ContentDocument" d ON d.id = r."documentId" WHERE r.id = NEW."homeRevisionId" AND d.kind = 'HOME') THEN RAISE EXCEPTION 'Invalid release root kinds' USING ERRCODE = '23514'; END IF;
    IF NOT EXISTS (SELECT 1 FROM "ReleaseRevision" WHERE "releaseId" = NEW.id AND "revisionId" = NEW."siteRevisionId") OR NOT EXISTS (SELECT 1 FROM "ReleaseRevision" WHERE "releaseId" = NEW.id AND "revisionId" = NEW."homeRevisionId") THEN RAISE EXCEPTION 'Release manifest must contain both roots' USING ERRCODE = '23514'; END IF;
    IF EXISTS (SELECT 1 FROM "ReleaseRevision" e JOIN "ContentRevision" r ON r.id = e."revisionId" JOIN "ContentDocument" d ON d.id = r."documentId" WHERE e."releaseId" = NEW.id AND (r."sealedAt" IS NULL OR NOT r."copyReviewed" OR d."archivedAt" IS NOT NULL)) THEN RAISE EXCEPTION 'Release revisions must be sealed, reviewed and active' USING ERRCODE = '23514'; END IF;
    IF EXISTS (SELECT 1 FROM "ReleaseRevision" e JOIN "RevisionReference" r ON r."sourceRevisionId" = e."revisionId" WHERE e."releaseId" = NEW.id AND NOT EXISTS (SELECT 1 FROM "ReleaseRevision" t WHERE t."releaseId" = NEW.id AND t."revisionId" = r."targetRevisionId")) THEN RAISE EXCEPTION 'Release manifest is missing a referenced revision' USING ERRCODE = '23514'; END IF;
    IF EXISTS (SELECT 1 FROM "ReleaseRevision" e JOIN "RevisionMediaUsage" u ON u."revisionId" = e."revisionId" JOIN "MediaAsset" m ON m.id = u."mediaId" WHERE e."releaseId" = NEW.id AND (m.status <> 'READY' OR m."archivedAt" IS NOT NULL)) THEN RAISE EXCEPTION 'Release media must be ready and active' USING ERRCODE = '23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_revision_seal_guard BEFORE UPDATE ON "ContentRevision" FOR EACH ROW EXECUTE FUNCTION cms_validate_seal();
CREATE TRIGGER cms_release_seal_guard BEFORE UPDATE ON "ContentRelease" FOR EACH ROW EXECUTE FUNCTION cms_validate_seal();

CREATE FUNCTION cms_require_sealed_at_commit() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE seal timestamp;
BEGIN
  IF TG_TABLE_NAME = 'ContentRevision' THEN SELECT "sealedAt" INTO seal FROM "ContentRevision" WHERE id = NEW.id;
  ELSE SELECT "sealedAt" INTO seal FROM "ContentRelease" WHERE id = NEW.id; END IF;
  IF seal IS NULL THEN RAISE EXCEPTION 'CMS snapshot must be sealed in its creation transaction' USING ERRCODE = '23514'; END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER cms_revision_sealed_at_commit AFTER INSERT ON "ContentRevision" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION cms_require_sealed_at_commit();
CREATE CONSTRAINT TRIGGER cms_release_sealed_at_commit AFTER INSERT ON "ContentRelease" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION cms_require_sealed_at_commit();

CREATE FUNCTION cms_guard_draft_pointer() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.id <> OLD.id OR NEW.kind <> OLD.kind OR NEW.version <> OLD.version + 1) THEN RAISE EXCEPTION 'Document identity is fixed and version must increment once' USING ERRCODE = '23514'; END IF;
  IF NEW."draftRevisionId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ContentRevision" WHERE id = NEW."draftRevisionId" AND "documentId" = NEW.id AND "sealedAt" IS NOT NULL) THEN RAISE EXCEPTION 'Draft pointer must target its own sealed revision' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_draft_pointer BEFORE INSERT OR UPDATE ON "ContentDocument" FOR EACH ROW EXECUTE FUNCTION cms_guard_draft_pointer();

CREATE FUNCTION cms_guard_site_pointer() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.version <> OLD.version + 1 THEN RAISE EXCEPTION 'Site version must increment once' USING ERRCODE = '23514'; END IF;
  IF NEW."publishedReleaseId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ContentRelease" WHERE id = NEW."publishedReleaseId" AND "siteId" = NEW.id AND "sealedAt" IS NOT NULL) THEN RAISE EXCEPTION 'Public pointer must target a sealed site release' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_site_pointer BEFORE INSERT OR UPDATE ON "Site" FOR EACH ROW EXECUTE FUNCTION cms_guard_site_pointer();

CREATE FUNCTION cms_guard_ready_media() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status = 'READY' AND ROW(NEW.kind, NEW.driver, NEW.status, NEW."storageKey", NEW."mimeType", NEW.bytes, NEW.checksum, NEW.width, NEW.height, NEW."durationMs", NEW."trustedSvg", NEW."sourcePath") IS DISTINCT FROM ROW(OLD.kind, OLD.driver, OLD.status, OLD."storageKey", OLD."mimeType", OLD.bytes, OLD.checksum, OLD.width, OLD.height, OLD."durationMs", OLD."trustedSvg", OLD."sourcePath") THEN RAISE EXCEPTION 'Ready media identity and bytes are immutable' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_ready_media BEFORE UPDATE ON "MediaAsset" FOR EACH ROW EXECUTE FUNCTION cms_guard_ready_media();

INSERT INTO "Site" (id, version) VALUES ('arusa', 0);
