-- Explicit NULL rejection: PostgreSQL CHECK accepts unknown unless coerced.
ALTER TABLE "ContentRevision" DROP CONSTRAINT "Revision_fields";
ALTER TABLE "ContentRevision" ADD CONSTRAINT "Revision_fields" CHECK ("revisionNumber" > 0 AND "schemaVersion" = 1 AND jsonb_typeof(payload) = 'object' AND COALESCE(payload->'schemaVersion' = '1'::jsonb, false));
ALTER TABLE "ContentRelease" DROP CONSTRAINT "Release_fields";
ALTER TABLE "ContentRelease" ADD CONSTRAINT "Release_fields" CHECK (version > 0 AND "schemaVersion" = 1 AND jsonb_typeof(snapshot) = 'object' AND COALESCE(snapshot->'schemaVersion' = '1'::jsonb, false));
ALTER TABLE "AuditEvent" ADD CONSTRAINT "Audit_summary" CHECK (length(btrim(summary)) > 0);

CREATE FUNCTION cms_require_open_snapshot_insert() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."sealedAt" IS NOT NULL THEN RAISE EXCEPTION 'Create open snapshot, attach references, then seal in the same transaction' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cms_revision_insert_open BEFORE INSERT ON "ContentRevision" FOR EACH ROW EXECUTE FUNCTION cms_require_open_snapshot_insert();
CREATE TRIGGER cms_release_insert_open BEFORE INSERT ON "ContentRelease" FOR EACH ROW EXECUTE FUNCTION cms_require_open_snapshot_insert();
