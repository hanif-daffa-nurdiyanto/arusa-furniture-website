--
-- PostgreSQL database dump
--

\restrict 1XMbrIRXtczalWuhPd0XPB00WdAgzr5mIhUKHjE8kjlDMYfkHJXmh7qYdifG4K9

-- Dumped from database version 15.19 (Homebrew)
-- Dumped by pg_dump version 18.6 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


--
-- Name: AuditAction; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."AuditAction" AS ENUM (
    'DOCUMENT_CREATED',
    'DRAFT_SAVED',
    'DOCUMENT_ARCHIVED',
    'MEDIA_READY',
    'MEDIA_ARCHIVED',
    'SITE_PUBLISHED',
    'SITE_ROLLED_BACK'
);


--
-- Name: ContentKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."ContentKind" AS ENUM (
    'SITE',
    'HOME',
    'PRODUCT',
    'LOOKBOOK',
    'STORY'
);


--
-- Name: MediaKind; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MediaKind" AS ENUM (
    'IMAGE',
    'VIDEO'
);


--
-- Name: MediaStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."MediaStatus" AS ENUM (
    'UPLOADING',
    'READY',
    'FAILED'
);


--
-- Name: StorageDriver; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StorageDriver" AS ENUM (
    'LOCAL',
    'S3'
);


--
-- Name: cms_guard_draft_pointer(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_guard_draft_pointer() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.id <> OLD.id OR NEW.kind <> OLD.kind OR NEW.version <> OLD.version + 1) THEN RAISE EXCEPTION 'Document identity is fixed and version must increment once' USING ERRCODE = '23514'; END IF;
  IF NEW."draftRevisionId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ContentRevision" WHERE id = NEW."draftRevisionId" AND "documentId" = NEW.id AND "sealedAt" IS NOT NULL) THEN RAISE EXCEPTION 'Draft pointer must target its own sealed revision' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;


--
-- Name: cms_guard_ready_media(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_guard_ready_media() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF OLD.status = 'READY' AND ROW(NEW.kind, NEW.driver, NEW.status, NEW."storageKey", NEW."mimeType", NEW.bytes, NEW.checksum, NEW.width, NEW.height, NEW."durationMs", NEW."trustedSvg", NEW."sourcePath") IS DISTINCT FROM ROW(OLD.kind, OLD.driver, OLD.status, OLD."storageKey", OLD."mimeType", OLD.bytes, OLD.checksum, OLD.width, OLD.height, OLD."durationMs", OLD."trustedSvg", OLD."sourcePath") THEN RAISE EXCEPTION 'Ready media identity and bytes are immutable' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;


--
-- Name: cms_guard_release_children(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_guard_release_children() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE parent_id uuid; parent_sealed timestamp;
BEGIN
  IF TG_OP = 'DELETE' THEN parent_id := OLD."releaseId"; ELSE parent_id := NEW."releaseId"; END IF;
  IF TG_OP = 'UPDATE' AND OLD."releaseId" <> NEW."releaseId" THEN RAISE EXCEPTION 'Cannot move release entries' USING ERRCODE = '23514'; END IF;
  SELECT "sealedAt" INTO parent_sealed FROM "ContentRelease" WHERE id = parent_id FOR UPDATE;
  IF FOUND AND parent_sealed IS NOT NULL THEN RAISE EXCEPTION 'Sealed release entries are immutable' USING ERRCODE = '23514'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;


--
-- Name: cms_guard_revision_children(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_guard_revision_children() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: cms_guard_site_pointer(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_guard_site_pointer() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.version <> OLD.version + 1 THEN RAISE EXCEPTION 'Site version must increment once' USING ERRCODE = '23514'; END IF;
  IF NEW."publishedReleaseId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ContentRelease" WHERE id = NEW."publishedReleaseId" AND "siteId" = NEW.id AND "sealedAt" IS NOT NULL) THEN RAISE EXCEPTION 'Public pointer must target a sealed site release' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;


--
-- Name: cms_immutable_snapshot(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_immutable_snapshot() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (to_jsonb(OLD)->>'sealedAt') IS NULL AND (to_jsonb(NEW)->>'sealedAt') IS NOT NULL AND (to_jsonb(OLD)-'sealedAt') = (to_jsonb(NEW)-'sealedAt') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'CMS snapshot is immutable' USING ERRCODE = '23514';
END $$;


--
-- Name: cms_require_open_snapshot_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_require_open_snapshot_insert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW."sealedAt" IS NOT NULL THEN RAISE EXCEPTION 'Create open snapshot, attach references, then seal in the same transaction' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END $$;


--
-- Name: cms_require_sealed_at_commit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_require_sealed_at_commit() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE seal timestamp;
BEGIN
  IF TG_TABLE_NAME = 'ContentRevision' THEN SELECT "sealedAt" INTO seal FROM "ContentRevision" WHERE id = NEW.id;
  ELSE SELECT "sealedAt" INTO seal FROM "ContentRelease" WHERE id = NEW.id; END IF;
  IF seal IS NULL THEN RAISE EXCEPTION 'CMS snapshot must be sealed in its creation transaction' USING ERRCODE = '23514'; END IF;
  RETURN NULL;
END $$;


--
-- Name: cms_validate_seal(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.cms_validate_seal() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Account" (
    id text NOT NULL,
    "accountId" text NOT NULL,
    "providerId" text NOT NULL,
    "userId" text NOT NULL,
    "accessToken" text,
    "refreshToken" text,
    "idToken" text,
    "accessTokenExpiresAt" timestamp(3) without time zone,
    "refreshTokenExpiresAt" timestamp(3) without time zone,
    scope text,
    password text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: AdminMembership; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AdminMembership" (
    id text NOT NULL,
    "userId" text NOT NULL,
    "bootstrapKey" text,
    role text DEFAULT 'ADMIN'::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: AuditEvent; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."AuditEvent" (
    id uuid NOT NULL,
    "actorId" text NOT NULL,
    action public."AuditAction" NOT NULL,
    "documentId" uuid,
    "mediaId" uuid,
    "releaseId" uuid,
    summary character varying(500) NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT "Audit_summary" CHECK ((length(btrim((summary)::text)) > 0))
);


--
-- Name: ContentDocument; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ContentDocument" (
    id uuid NOT NULL,
    kind public."ContentKind" NOT NULL,
    slug character varying(120) NOT NULL,
    "legacyKey" text,
    version integer DEFAULT 0 NOT NULL,
    "draftRevisionId" uuid,
    "archivedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    CONSTRAINT "Document_fields" CHECK (((version >= 0) AND ((slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text) AND (((kind = 'SITE'::public."ContentKind") AND ((slug)::text = 'site'::text)) OR ((kind = 'HOME'::public."ContentKind") AND ((slug)::text = 'home'::text)) OR (kind <> ALL (ARRAY['SITE'::public."ContentKind", 'HOME'::public."ContentKind"])))))
);


--
-- Name: ContentRelease; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ContentRelease" (
    id uuid NOT NULL,
    "siteId" text DEFAULT 'arusa'::text NOT NULL,
    version integer NOT NULL,
    "schemaVersion" integer DEFAULT 1 NOT NULL,
    "siteRevisionId" uuid NOT NULL,
    "homeRevisionId" uuid NOT NULL,
    snapshot jsonb NOT NULL,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "sealedAt" timestamp(3) without time zone,
    "publicMediaIds" uuid[] DEFAULT ARRAY[]::uuid[] NOT NULL,
    CONSTRAINT "Release_fields" CHECK (((version > 0) AND ("schemaVersion" = 1) AND (jsonb_typeof(snapshot) = 'object'::text) AND COALESCE(((snapshot -> 'schemaVersion'::text) = '1'::jsonb), false)))
);


--
-- Name: ContentRevision; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ContentRevision" (
    id uuid NOT NULL,
    "documentId" uuid NOT NULL,
    "revisionNumber" integer NOT NULL,
    "schemaVersion" integer DEFAULT 1 NOT NULL,
    payload jsonb NOT NULL,
    "copyReviewed" boolean DEFAULT false NOT NULL,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "sealedAt" timestamp(3) without time zone,
    CONSTRAINT "Revision_fields" CHECK ((("revisionNumber" > 0) AND ("schemaVersion" = 1) AND (jsonb_typeof(payload) = 'object'::text) AND COALESCE(((payload -> 'schemaVersion'::text) = '1'::jsonb), false)))
);


--
-- Name: MediaAsset; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."MediaAsset" (
    id uuid NOT NULL,
    "legacyKey" text,
    kind public."MediaKind" NOT NULL,
    driver public."StorageDriver" NOT NULL,
    status public."MediaStatus" DEFAULT 'UPLOADING'::public."MediaStatus" NOT NULL,
    "stagingKey" text,
    "storageKey" text,
    "sourcePath" text,
    "mimeType" text,
    bytes integer,
    checksum character varying(64),
    width double precision,
    height double precision,
    "durationMs" integer,
    "trustedSvg" boolean DEFAULT false NOT NULL,
    "archivedAt" timestamp(3) without time zone,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    label character varying(160) DEFAULT 'Untitled media'::character varying NOT NULL,
    CONSTRAINT "Media_dimensions" CHECK ((((bytes IS NULL) OR (bytes > 0)) AND ((width IS NULL) OR ((width > (0)::double precision) AND (width <= (100000)::double precision))) AND ((height IS NULL) OR ((height > (0)::double precision) AND (height <= (100000)::double precision))) AND (("durationMs" IS NULL) OR ("durationMs" > 0)))),
    CONSTRAINT "Ready_media_complete" CHECK (((status <> 'READY'::public."MediaStatus") OR (("storageKey" IS NOT NULL) AND (length("storageKey") > 0) AND (checksum IS NOT NULL) AND ((checksum)::text ~ '^[0-9a-f]{64}$'::text) AND (bytes IS NOT NULL) AND (width IS NOT NULL) AND (height IS NOT NULL) AND ("mimeType" IS NOT NULL) AND (((kind = 'IMAGE'::public."MediaKind") AND (bytes <= 20971520) AND ((width * height) <= (24000000)::double precision) AND (("mimeType" = ANY (ARRAY['image/jpeg'::text, 'image/png'::text, 'image/webp'::text, 'image/avif'::text])) OR (("mimeType" = 'image/svg+xml'::text) AND "trustedSvg"))) OR ((kind = 'VIDEO'::public."MediaKind") AND (bytes <= 52428800) AND ("mimeType" = 'video/mp4'::text) AND ("durationMs" IS NOT NULL) AND ("durationMs" <= 60000))))))
);


--
-- Name: RateLimit; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."RateLimit" (
    id text NOT NULL,
    key text NOT NULL,
    count integer NOT NULL,
    "lastRequest" bigint NOT NULL
);


--
-- Name: ReleaseRevision; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."ReleaseRevision" (
    id uuid NOT NULL,
    "releaseId" uuid NOT NULL,
    "documentId" uuid NOT NULL,
    "revisionId" uuid NOT NULL
);


--
-- Name: RevisionMediaUsage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."RevisionMediaUsage" (
    id uuid NOT NULL,
    "revisionId" uuid NOT NULL,
    "mediaId" uuid NOT NULL,
    "fieldPath" character varying(240) NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    CONSTRAINT "Usage_fields" CHECK ((("position" >= 0) AND (length(("fieldPath")::text) > 0)))
);


--
-- Name: RevisionReference; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."RevisionReference" (
    id uuid NOT NULL,
    "sourceRevisionId" uuid NOT NULL,
    "targetRevisionId" uuid NOT NULL,
    "fieldPath" character varying(240) NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    CONSTRAINT "Reference_fields" CHECK ((("position" >= 0) AND (length(("fieldPath")::text) > 0) AND ("sourceRevisionId" <> "targetRevisionId")))
);


--
-- Name: Session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Session" (
    id text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    token text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "ipAddress" text,
    "userAgent" text,
    "userId" text NOT NULL
);


--
-- Name: Site; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Site" (
    id text DEFAULT 'arusa'::text NOT NULL,
    version integer DEFAULT 0 NOT NULL,
    "publishedReleaseId" uuid,
    CONSTRAINT "Site_singleton" CHECK (((id = 'arusa'::text) AND (version >= 0)))
);


--
-- Name: User; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."User" (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "emailVerified" boolean DEFAULT false NOT NULL,
    image text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: Verification; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Verification" (
    id text NOT NULL,
    identifier text NOT NULL,
    value text NOT NULL,
    "expiresAt" timestamp(3) without time zone NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Data for Name: Account; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Account" (id, "accountId", "providerId", "userId", "accessToken", "refreshToken", "idToken", "accessTokenExpiresAt", "refreshTokenExpiresAt", scope, password, "createdAt", "updatedAt") FROM stdin;
823a5b53-2a84-4a33-9f1c-12b1c652a6c3	fd680266-5f29-405e-8757-46510def5437	credential	fd680266-5f29-405e-8757-46510def5437	\N	\N	\N	\N	\N	\N	a6c89b227bea693f6d3f17694d8eee6c:a682753a71f07a76585974bbcb1a74dc70daaf14a552e76f7f2c71d8aa8447bf1318f953700b2f4c54a46fb7ae2960731d222d09f84a1458ea5676c1fec1b009	2026-12-04 06:48:29.927	2026-12-04 06:49:58.512
\.


--
-- Data for Name: AdminMembership; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."AdminMembership" (id, "userId", "bootstrapKey", role, active, "createdAt", "updatedAt") FROM stdin;
6ac5e67b-b6eb-48b3-81a7-35cb688550e3	fd680266-5f29-405e-8757-46510def5437	primary	ADMIN	t	2026-12-04 06:48:29.812	2026-12-04 06:48:29.812
\.


--
-- Data for Name: AuditEvent; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."AuditEvent" (id, "actorId", action, "documentId", "mediaId", "releaseId", summary, "createdAt") FROM stdin;
415706e0-1689-4419-9b80-5124323da9cf	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	10a2e485-265d-4b13-9ca0-ced1f38f8ed9	\N	Verified media is ready.	2026-12-04 07:17:29.106
ea65a24a-aacc-4666-a9da-2265f37cacc8	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	af99e4a7-0e13-4454-a233-2315f8e3c9ee	\N	Verified media is ready.	2026-12-04 07:17:29.227
5ad52349-84c7-4b8e-ac9a-4a68c2dd402a	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	cc8529ff-3079-4e37-8bb1-bb113e794871	\N	Verified media is ready.	2026-12-04 07:17:29.322
980879d3-fc70-4402-8361-d95d189e8e15	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	01f9c6a6-1f93-4211-8050-5ba8f8f65b68	\N	Verified media is ready.	2026-12-04 07:17:29.452
ebd96f6b-de67-4461-98e5-60faf1a7632d	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	2bdfaa31-3167-4428-8233-074fc5ace353	\N	Verified media is ready.	2026-12-04 07:17:29.575
6a212a7d-f875-47a1-a05e-f18938dfca07	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	3407c002-1820-48e0-916b-74aa769c1bf0	\N	Verified media is ready.	2026-12-04 07:17:29.678
92e44720-f4f8-484a-889a-db40dd38b404	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	48c3823b-e922-46f0-bb27-82d305d5a43a	\N	Verified media is ready.	2026-12-04 07:17:29.783
a4c2711d-e181-49c4-b6b6-eba228130efd	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	3c595c5b-d062-484b-9a08-2d6afcbddead	\N	Verified media is ready.	2026-12-04 07:17:29.921
421f9d0c-fdb5-4dd2-a817-103e3ee7ebed	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	\N	Verified media is ready.	2026-12-04 07:17:30.037
f6694ab4-f06e-41be-b32e-346a03cf5b9d	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	ce700bf5-cd10-48be-942b-8631f3d51a73	\N	Verified media is ready.	2026-12-04 07:17:30.089
c046327c-c3dc-4b76-96a4-14130456b2d7	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	490282d1-5605-4e42-b3f9-afa95ec103ca	\N	Verified media is ready.	2026-12-04 07:17:30.142
f14d449c-7348-460a-8f8b-7e4df9d3b333	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	70e86a9b-f2e7-45aa-ba25-281b0238871f	\N	Verified media is ready.	2026-12-04 07:17:30.201
71817e76-70d9-4728-9f37-abcbbfca4a50	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	3c95c6c5-cefb-442d-9cf3-1bd499dd6790	\N	Verified media is ready.	2026-12-04 07:17:30.246
959ad67a-65fc-4afc-8718-ceb31bfc9c32	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	634cec28-acde-4cbe-9ba6-a10c16b33824	\N	Verified media is ready.	2026-12-04 07:17:30.294
1a4830e8-b259-481f-9699-20cc32eb6477	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	8a94ade4-61eb-4a0a-a411-9a00ae83bd9b	\N	Verified media is ready.	2026-12-04 07:17:30.392
a6deabcf-2327-4f6b-bf57-694457ae0748	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	394cb5c7-35fd-4ddb-901f-2ba1831c973c	\N	Verified media is ready.	2026-12-04 07:17:30.447
dad3aa18-fd5a-4898-827b-9e28ee0112c8	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	08abf48b-aa3e-49dc-ab76-6dd09289b717	\N	Verified media is ready.	2026-12-04 07:17:30.518
ff00377a-82aa-47c0-a838-e82c418e19c2	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	f13b495b-6cac-4fb7-b9e2-0ef60ff939ae	\N	Verified media is ready.	2026-12-04 07:17:30.595
b2f26184-8357-4152-a847-c114abbecb18	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	a4df576d-9f86-4488-b838-bf2474772e5d	\N	Verified media is ready.	2026-12-04 07:17:30.646
ffb64b0c-c8be-40f0-a4f8-aef3556aa9c1	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	20b3ceef-b8ce-45d9-844e-c2634f96c535	\N	Verified media is ready.	2026-12-04 07:17:30.706
769f218c-460f-487f-8a0f-d837d7cf14d6	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	b6379a3a-35c0-42a7-abfe-ebeda93b61d9	\N	Verified media is ready.	2026-12-04 07:17:30.765
dc0c6987-b0f6-43f5-91a2-ddf691af4136	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	f4ef210e-e4bc-47d1-8782-7eee0e477717	\N	Verified media is ready.	2026-12-04 07:17:30.815
ab551a09-b3bc-4733-bb60-40f9f8f343d5	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	57ffe946-9d3f-4d28-ab48-5c0c301ad647	\N	Verified media is ready.	2026-12-04 07:17:30.869
9ffe3261-8ef7-42d3-b71b-33a9f8e7a46a	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	2ac81009-09b4-4c15-93c2-639958e45de3	\N	Verified media is ready.	2026-12-04 07:17:30.995
3752979d-748b-4d33-ada6-a2600c4155d2	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	b6b73492-0d5c-4a58-b47b-20ad564744fd	\N	Verified media is ready.	2026-12-04 07:17:31.077
0e6bbd29-137f-419e-9e3b-54c250dcfca5	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	1222f2f3-9325-432c-8b75-47fbd302e177	\N	Verified media is ready.	2026-12-04 07:17:31.227
5b24c3b9-cf13-4b0d-af58-415cb8c42802	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	e9060238-17a2-480d-adfc-f913e8bb3c40	\N	Verified media is ready.	2026-12-04 07:17:31.315
6084ceb7-30a0-4187-ba2b-a71474f04a6b	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	6e931b1a-6128-4163-ae21-bb60d0f367b5	\N	Verified media is ready.	2026-12-04 07:17:31.807
f7d745ff-0202-4399-b5b5-54e3fc13b45d	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	054e1de7-404b-4e71-ae63-38d0d7bc63c6	\N	Verified media is ready.	2026-12-04 07:17:31.901
142b3b83-3ff6-429f-964b-4c4b0965882b	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	7f3193a9-baa2-4dfe-914a-4c5af7c941a6	\N	Verified media is ready.	2026-12-04 07:17:31.994
5f34165b-0417-4014-b109-6a9903aa3b50	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7	\N	Verified media is ready.	2026-12-04 07:17:32.098
8fdbaad3-1f84-4916-bf79-55c97e524cdc	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	54ff29a3-0a2f-49a3-b47d-797dbd000b80	\N	Verified media is ready.	2026-12-04 07:17:32.221
370fe486-fc66-4c0b-b9d7-3eec9577bfde	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	f5e922a7-bd43-46ec-88d9-65fec6477f8d	\N	Verified media is ready.	2026-12-04 07:17:32.231
ffcf15a2-a68d-4125-a64f-cfaeab4bbc21	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	307b088a-c023-45b5-8564-4de1c23a10e0	\N	Verified media is ready.	2026-12-04 07:17:32.239
6b5fb4e2-8e43-4680-a84d-aec8a0cfaf3a	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	c8395c22-0ea4-4e9c-9344-16f8bd8af615	\N	Verified media is ready.	2026-12-04 07:17:32.247
c36e1b70-d882-4e8b-910e-17281120dd36	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	7aed2d41-4802-4f24-82db-063f1f8c8a2a	\N	Verified media is ready.	2026-12-04 07:17:32.257
905a852c-8c24-4b9e-8daf-4e31cbf84555	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	9cb5e270-f546-47ce-a1fc-1e41348b9df7	\N	Verified media is ready.	2026-12-04 07:17:32.267
cbcab5c2-cd4f-4f69-b42d-e9604dd7e40c	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	54c54c20-7576-493c-a522-61329ba88813	\N	Verified media is ready.	2026-12-04 07:17:32.276
daeecae3-c5d2-4b27-a3a1-e107c7a96204	fd680266-5f29-405e-8757-46510def5437	MEDIA_READY	\N	219bd9ed-93c7-4a68-a8ab-7dc80a426bd1	\N	Verified media is ready.	2026-12-04 07:17:32.456
b7eeb431-2511-4470-bc43-a4f5bdbbd578	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	2d486036-9189-4a1a-93c2-e732db3cddf8	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.376
ebbe3b23-4d2a-46fa-a6ea-3f27ae3afc74	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	2d486036-9189-4a1a-93c2-e732db3cddf8	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.432
b74d1e4a-6abc-4432-9d42-af69272f39ca	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	d11cbc9a-60ac-4bbb-99cd-9a079a5b1cb2	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.439
c6b39340-a55a-4199-888a-08b47da28a54	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	d11cbc9a-60ac-4bbb-99cd-9a079a5b1cb2	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.449
9a547965-b72d-41f3-8644-c3d11a12c052	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	99fdaa27-2bd3-4536-af03-1734a0918ee9	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.454
cb48ebdb-0769-4c93-9080-9489dfcb6b97	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	99fdaa27-2bd3-4536-af03-1734a0918ee9	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.467
f3576f84-1a59-44ea-80a2-bb70be3f8fd2	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	bcf1fb24-0e55-4207-9524-6f51728a11b0	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.472
65d787d9-0962-49bb-a5b4-1487615ef23d	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	bcf1fb24-0e55-4207-9524-6f51728a11b0	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.481
128fe844-7b78-45c3-ba51-26f077f4b796	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	d40dbaff-3445-40db-896e-e56d700e5d7d	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.485
c1ad23a8-25e1-4eb8-99f1-a4ba90238973	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	d40dbaff-3445-40db-896e-e56d700e5d7d	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.494
dd48561d-c999-4747-8d8e-f77dbe825d84	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	1f8a152b-c237-4da1-b6c6-86f893e74d25	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.5
e382e18d-ea8a-4fe4-933c-602d85127311	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	1f8a152b-c237-4da1-b6c6-86f893e74d25	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.509
efeb0710-0664-4111-99af-0d1a30e9c5ab	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	9af45e2e-51aa-403b-b89b-5e01dfe83092	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.513
43efee48-b3e6-4662-b2f5-05f31491d3eb	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	9af45e2e-51aa-403b-b89b-5e01dfe83092	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.522
1ce5475f-5494-455c-b184-57d383f4ae89	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	051a27f3-1198-48d9-b615-c23791227ade	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.526
b431490f-b9df-48ac-b881-0b70614b7815	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	051a27f3-1198-48d9-b615-c23791227ade	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.534
53d5e8e1-3c6f-4ee6-a475-911921626127	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	1800602e-0737-46bc-a082-480ea8d1797b	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.539
845bdafe-eba2-48de-9701-2a5d77f52d7a	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	1800602e-0737-46bc-a082-480ea8d1797b	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.552
7e2b905b-3070-4a1f-a011-14871b12426a	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	848a8b1e-d171-4dc0-9bae-c30cc882232c	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.557
cdb4a0b4-3b58-41fe-9e21-5e9b1e144a57	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	848a8b1e-d171-4dc0-9bae-c30cc882232c	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.564
113c64e7-bed9-4c6b-999e-ec5b1e49b9da	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	3f320027-8abd-4288-91f9-b760ba80f76c	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.569
ca91438e-f97e-4471-b29a-d94c4148dd85	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	3f320027-8abd-4288-91f9-b760ba80f76c	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.578
d4399866-b408-4dfd-a082-2d4ce5d9840f	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	1d53333f-e7c2-4657-aac3-2c43733af9d7	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.582
d9eed7fe-e9b4-4d5a-82e4-f0809a805a33	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	1d53333f-e7c2-4657-aac3-2c43733af9d7	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.589
e213cf00-2623-4eed-bb9e-335c93639841	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	2ca12ff4-009e-409d-afa2-d4323f6f988a	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.594
9a407f3c-dd5b-4b48-b553-4a4ca41418d9	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	2ca12ff4-009e-409d-afa2-d4323f6f988a	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.602
0d0b93d2-8ca5-4ac9-8282-8cc7e87a831f	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	a11bcaf5-ad5e-4b91-bf71-c53f211b7b4a	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.609
76e34540-88f8-4cf0-bbae-eac9418a9cda	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	a11bcaf5-ad5e-4b91-bf71-c53f211b7b4a	\N	\N	Saved product revision 1.	2026-12-04 07:23:31.616
d78f89b5-fd54-441a-bd05-19c7fd5fe02b	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	c59febf9-00ee-42c5-8d1a-b3d6bff571de	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.621
d5a2391d-e663-4a92-9681-845815c5378a	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	c59febf9-00ee-42c5-8d1a-b3d6bff571de	\N	\N	Saved story revision 1.	2026-12-04 07:23:31.632
5b80a91c-2d5b-4113-9a4c-5c445c10a24c	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	31151591-19f6-4f82-897d-66c77018c79e	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.637
83714afb-8197-4753-8dc2-8468c853f719	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	31151591-19f6-4f82-897d-66c77018c79e	\N	\N	Saved story revision 1.	2026-12-04 07:23:31.647
07e22729-13e7-4ba0-bc13-ecc3ea15295e	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	be281c4c-ff0c-4708-ba11-b4f6a9125b41	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.652
dc13f28d-8506-428b-a211-6c8ef9e566c0	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	be281c4c-ff0c-4708-ba11-b4f6a9125b41	\N	\N	Saved story revision 1.	2026-12-04 07:23:31.661
a77912ea-48be-443b-aa38-f08667cad8fd	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	f202930b-93a5-4647-aa8d-e2f839f157ce	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.666
386e3fde-8384-4fc3-85b9-24df1b527ca2	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	f202930b-93a5-4647-aa8d-e2f839f157ce	\N	\N	Saved story revision 1.	2026-12-04 07:23:31.674
1acd9139-1e30-4534-a8dd-203d5e4a6d80	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	20768904-30f8-4fb6-85d9-7d97c76cad76	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.679
c2092630-a8a2-4f7e-8d25-fdae3fec97cf	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	20768904-30f8-4fb6-85d9-7d97c76cad76	\N	\N	Saved lookbook revision 1.	2026-12-04 07:23:31.715
2e1d56a4-60ba-433a-9000-3dec5457c320	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	26ac31b9-680f-43cd-9df1-92d2fc344b72	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.721
b248ec8e-34d4-4d81-8f2e-a7757885b511	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	26ac31b9-680f-43cd-9df1-92d2fc344b72	\N	\N	Saved site revision 1.	2026-12-04 07:23:31.734
ae9faadd-a7ab-49da-ad13-0cf82f544418	fd680266-5f29-405e-8757-46510def5437	DOCUMENT_CREATED	d16118dc-d7f5-46df-8a89-5840c4c79d3c	\N	\N	Imported starter content as an unreviewed draft.	2026-12-04 07:23:31.74
8e28f479-46b0-43e0-84be-a7d2ec2628fa	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	d16118dc-d7f5-46df-8a89-5840c4c79d3c	\N	\N	Saved home revision 1.	2026-12-04 07:23:31.786
4a042356-6ffc-4df7-a024-5c5854868eef	fd680266-5f29-405e-8757-46510def5437	DRAFT_SAVED	d16118dc-d7f5-46df-8a89-5840c4c79d3c	\N	\N	Saved home revision 2.	2026-12-05 07:02:51.147
\.


--
-- Data for Name: ContentDocument; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ContentDocument" (id, kind, slug, "legacyKey", version, "draftRevisionId", "archivedAt", "createdAt", "updatedAt") FROM stdin;
2d486036-9189-4a1a-93c2-e732db3cddf8	PRODUCT	featured-native-iron-chair	seed:product:featured-native-iron-chair	1	3905820b-7dfb-4efd-b48f-861a1c981ca6	\N	2026-12-04 07:23:31.361	2026-12-04 07:23:31.43
d11cbc9a-60ac-4bbb-99cd-9a079a5b1cb2	PRODUCT	featured-century-dashe	seed:product:featured-century-dashe	1	dc35edbc-ceb7-4607-9c08-680761af42a1	\N	2026-12-04 07:23:31.438	2026-12-04 07:23:31.448
99fdaa27-2bd3-4536-af03-1734a0918ee9	PRODUCT	featured-native-light-chair	seed:product:featured-native-light-chair	1	c371f1b5-ff48-4023-8537-a1362fd29189	\N	2026-12-04 07:23:31.453	2026-12-04 07:23:31.466
bcf1fb24-0e55-4207-9524-6f51728a11b0	PRODUCT	featured-paola-wood-lamp	seed:product:featured-paola-wood-lamp	1	064ca60d-d324-4a55-8b07-56b569653edd	\N	2026-12-04 07:23:31.47	2026-12-04 07:23:31.48
d40dbaff-3445-40db-896e-e56d700e5d7d	PRODUCT	lifestyle-iglenix-vase	seed:product:lifestyle-iglenix-vase	1	518f1ed0-8029-4ab4-83b4-d60510514a71	\N	2026-12-04 07:23:31.484	2026-12-04 07:23:31.493
1f8a152b-c237-4da1-b6c6-86f893e74d25	PRODUCT	lifestyle-atajux-lamp	seed:product:lifestyle-atajux-lamp	1	73a93ee4-65dc-4b44-885b-0dc6ac611d86	\N	2026-12-04 07:23:31.499	2026-12-04 07:23:31.509
9af45e2e-51aa-403b-b89b-5e01dfe83092	PRODUCT	lookbook-lookbook-01	seed:product:lookbook-lookbook-01	1	6d528da4-cf40-455a-ab82-a8fb241cb889	\N	2026-12-04 07:23:31.512	2026-12-04 07:23:31.521
051a27f3-1198-48d9-b615-c23791227ade	PRODUCT	lookbook-lookbook-02	seed:product:lookbook-lookbook-02	1	1105420c-f446-4015-8e0d-1d16d9f3055f	\N	2026-12-04 07:23:31.525	2026-12-04 07:23:31.533
1800602e-0737-46bc-a082-480ea8d1797b	PRODUCT	lookbook-lookbook-03	seed:product:lookbook-lookbook-03	1	f635ddfd-2c35-44bc-bc41-5fb2edad3874	\N	2026-12-04 07:23:31.538	2026-12-04 07:23:31.551
848a8b1e-d171-4dc0-9bae-c30cc882232c	PRODUCT	lookbook-lookbook-04	seed:product:lookbook-lookbook-04	1	6dd0329b-6542-4d96-926b-bc6b895039df	\N	2026-12-04 07:23:31.556	2026-12-04 07:23:31.564
3f320027-8abd-4288-91f9-b760ba80f76c	PRODUCT	lookbook-lookbook-05	seed:product:lookbook-lookbook-05	1	9e719947-263e-42f2-8cc8-96706020ee88	\N	2026-12-04 07:23:31.568	2026-12-04 07:23:31.576
1d53333f-e7c2-4657-aac3-2c43733af9d7	PRODUCT	lookbook-lookbook-06	seed:product:lookbook-lookbook-06	1	bf89be48-08c2-4328-87b0-25e4865e2238	\N	2026-12-04 07:23:31.581	2026-12-04 07:23:31.588
2ca12ff4-009e-409d-afa2-d4323f6f988a	PRODUCT	lookbook-lookbook-07	seed:product:lookbook-lookbook-07	1	51db568c-eb44-4b5c-85d0-5092b2d952a3	\N	2026-12-04 07:23:31.593	2026-12-04 07:23:31.601
a11bcaf5-ad5e-4b91-bf71-c53f211b7b4a	PRODUCT	lookbook-lookbook-08	seed:product:lookbook-lookbook-08	1	e173e956-da20-4267-91d0-4f2d4b03e961	\N	2026-12-04 07:23:31.608	2026-12-04 07:23:31.615
c59febf9-00ee-42c5-8d1a-b3d6bff571de	STORY	considered-spaces	seed:story:considered-spaces	1	49e001b4-f9fa-4e42-91fe-62ba51521ae6	\N	2026-12-04 07:23:31.62	2026-12-04 07:23:31.631
31151591-19f6-4f82-897d-66c77018c79e	STORY	quiet-moments	seed:story:quiet-moments	1	02e9c970-a4e1-400d-8331-3c2a1d4f7b3a	\N	2026-12-04 07:23:31.635	2026-12-04 07:23:31.647
be281c4c-ff0c-4708-ba11-b4f6a9125b41	STORY	light-and-form	seed:story:light-and-form	1	5b8301ce-357b-46e7-87b9-7948050872f1	\N	2026-12-04 07:23:31.651	2026-12-04 07:23:31.66
f202930b-93a5-4647-aa8d-e2f839f157ce	STORY	everyday-colour	seed:story:everyday-colour	1	a9afdfd7-bef7-47d6-977d-567f91d0e93d	\N	2026-12-04 07:23:31.665	2026-12-04 07:23:31.673
20768904-30f8-4fb6-85d9-7d97c76cad76	LOOKBOOK	lookbook	seed:lookbook:main	1	c2c6b39e-5a99-4933-bded-b6adb22d2a45	\N	2026-12-04 07:23:31.678	2026-12-04 07:23:31.715
26ac31b9-680f-43cd-9df1-92d2fc344b72	SITE	site	seed:site	1	5f7edbc1-a56b-4bb4-baae-451454bc2184	\N	2026-12-04 07:23:31.72	2026-12-04 07:23:31.732
d16118dc-d7f5-46df-8a89-5840c4c79d3c	HOME	home	seed:home	2	38a6ad92-06fe-4c90-8f4b-db375938efb0	\N	2026-12-04 07:23:31.739	2026-12-05 07:02:51.141
\.


--
-- Data for Name: ContentRelease; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ContentRelease" (id, "siteId", version, "schemaVersion", "siteRevisionId", "homeRevisionId", snapshot, "createdById", "createdAt", "sealedAt", "publicMediaIds") FROM stdin;
\.


--
-- Data for Name: ContentRevision; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ContentRevision" (id, "documentId", "revisionNumber", "schemaVersion", payload, "copyReviewed", "createdById", "createdAt", "sealedAt") FROM stdin;
6d528da4-cf40-455a-ab82-a8fb241cb889	9af45e2e-51aa-403b-b89b-5e01dfe83092	1	1	{"name": "Native iron chair", "image": {"alt": "Dark blue corner sofa", "mediaId": "b6379a3a-35c0-42a7-abfe-ebeda93b61d9", "decorative": false}, "price": {"kind": "display", "label": "$4,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.517	2026-12-04 07:23:31.519
1105420c-f446-4015-8e0d-1d16d9f3055f	051a27f3-1198-48d9-b615-c23791227ade	1	1	{"name": "Century dashe", "image": {"alt": "Wooden two-drawer bedside cabinet with gold legs", "mediaId": "f4ef210e-e4bc-47d1-8782-7eee0e477717", "decorative": false}, "price": {"kind": "display", "label": "$1,799"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.529	2026-12-04 07:23:31.532
f635ddfd-2c35-44bc-bc41-5fb2edad3874	1800602e-0737-46bc-a082-480ea8d1797b	1	1	{"name": "Native light chair", "image": {"alt": "Pendant light with green glass globes", "mediaId": "57ffe946-9d3f-4d28-ab48-5c0c301ad647", "decorative": false}, "price": {"kind": "display", "label": "$4,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.547	2026-12-04 07:23:31.549
3905820b-7dfb-4efd-b48f-861a1c981ca6	2d486036-9189-4a1a-93c2-e732db3cddf8	1	1	{"name": "Native iron chair", "image": {"alt": "Folded blue bedding", "mediaId": "ce700bf5-cd10-48be-942b-8631f3d51a73", "decorative": false}, "price": {"kind": "display", "label": "$4,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.396	2026-12-04 07:23:31.417
dc35edbc-ceb7-4607-9c08-680761af42a1	d11cbc9a-60ac-4bbb-99cd-9a079a5b1cb2	1	1	{"name": "Century dashe", "image": {"alt": "Two globe lamps on pale green bases", "mediaId": "490282d1-5605-4e42-b3f9-afa95ec103ca", "decorative": false}, "price": {"kind": "display", "label": "$1,799"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.443	2026-12-04 07:23:31.446
c371f1b5-ff48-4023-8537-a1362fd29189	99fdaa27-2bd3-4536-af03-1734a0918ee9	1	1	{"name": "Native light chair", "image": {"alt": "Rounded upholstered cream chair", "mediaId": "70e86a9b-f2e7-45aa-ba25-281b0238871f", "decorative": false}, "price": {"kind": "display", "label": "$4,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.46	2026-12-04 07:23:31.464
064ca60d-d324-4a55-8b07-56b569653edd	bcf1fb24-0e55-4207-9524-6f51728a11b0	1	1	{"name": "Paola wood lamp", "image": {"alt": "Dark green cushions", "mediaId": "3c95c6c5-cefb-442d-9cf3-1bd499dd6790", "decorative": false}, "price": {"kind": "display", "label": "$5,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.477	2026-12-04 07:23:31.478
518f1ed0-8029-4ab4-83b4-d60510514a71	d40dbaff-3445-40db-896e-e56d700e5d7d	1	1	{"name": "Iglenix vase", "image": {"alt": "Natural rattan armchair", "mediaId": "f13b495b-6cac-4fb7-b9e2-0ef60ff939ae", "decorative": false}, "price": {"kind": "display", "label": "$2,299"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.489	2026-12-04 07:23:31.491
73a93ee4-65dc-4b44-885b-0dc6ac611d86	1f8a152b-c237-4da1-b6c6-86f893e74d25	1	1	{"name": "Atajux lamp", "image": {"alt": "Navy bedside cabinet with gold handles and legs", "mediaId": "a4df576d-9f86-4488-b838-bf2474772e5d", "decorative": false}, "price": {"kind": "display", "label": "$2,399"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.504	2026-12-04 07:23:31.507
6dd0329b-6542-4d96-926b-bc6b895039df	848a8b1e-d171-4dc0-9bae-c30cc882232c	1	1	{"name": "Paola wood lamp", "image": {"alt": "Navy bedside cabinet with gold handles and legs", "mediaId": "a4df576d-9f86-4488-b838-bf2474772e5d", "decorative": false}, "price": {"kind": "display", "label": "$5,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.56	2026-12-04 07:23:31.562
9e719947-263e-42f2-8cc8-96706020ee88	3f320027-8abd-4288-91f9-b760ba80f76c	1	1	{"name": "Native iron chair", "image": {"alt": "Grey corner sofa", "mediaId": "634cec28-acde-4cbe-9ba6-a10c16b33824", "decorative": false}, "price": {"kind": "display", "label": "$4,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.572	2026-12-04 07:23:31.574
bf89be48-08c2-4328-87b0-25e4865e2238	1d53333f-e7c2-4657-aac3-2c43733af9d7	1	1	{"name": "Century dashe", "image": {"alt": "Cream bedside cabinet with a woven front", "mediaId": "8a94ade4-61eb-4a0a-a411-9a00ae83bd9b", "decorative": false}, "price": {"kind": "display", "label": "$1,799"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.585	2026-12-04 07:23:31.587
51db568c-eb44-4b5c-85d0-5092b2d952a3	2ca12ff4-009e-409d-afa2-d4323f6f988a	1	1	{"name": "Native light chair", "image": {"alt": "Pendant light with multicoloured glass globes", "mediaId": "394cb5c7-35fd-4ddb-901f-2ba1831c973c", "decorative": false}, "price": {"kind": "display", "label": "$4,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.597	2026-12-04 07:23:31.599
e173e956-da20-4267-91d0-4f2d4b03e961	a11bcaf5-ad5e-4b91-bf71-c53f211b7b4a	1	1	{"name": "Paola wood lamp", "image": {"alt": "Round speckled ceramic lamp base", "mediaId": "08abf48b-aa3e-49dc-ab76-6dd09289b717", "decorative": false}, "price": {"kind": "display", "label": "$5,990"}, "description": "", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.612	2026-12-04 07:23:31.614
49e001b4-f9fa-4e42-91fe-62ba51521ae6	c59febf9-00ee-42c5-8d1a-b3d6bff571de	1	1	{"body": ["Thoughtful furniture, familiar textures and a few treasured objects bring a room together. Explore the details that make a space feel personal."], "image": {"mobile": {"alt": "A sunlit showroom with upholstered lounge chairs", "mediaId": "54ff29a3-0a2f-49a3-b47d-797dbd000b80", "decorative": false}, "desktop": {"alt": "Navy sofa with cream cushions beside a brass side table", "mediaId": "054e1de7-404b-4e71-ae63-38d0d7bc63c6", "decorative": false}}, "title": "Spaces with a personal touch", "excerpt": "Thoughtful furniture, familiar textures and a few treasured objects bring a room together. Explore the details that make a space feel personal.", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.626	2026-12-04 07:23:31.629
02e9c970-a4e1-400d-8331-3c2a1d4f7b3a	31151591-19f6-4f82-897d-66c77018c79e	1	1	{"body": ["Soft fabrics and warm tones make room for a slower start. A bedroom can be a simple collection of things that feel good to live with."], "image": {"mobile": {"alt": "A bedroom with neutral textiles and indoor plants", "mediaId": "bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5", "decorative": false}, "desktop": {"alt": "A bedroom with neutral textiles and indoor plants", "mediaId": "bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5", "decorative": false}}, "title": "A place for quiet moments", "excerpt": "Soft fabrics and warm tones make room for a slower start. A bedroom can be a simple collection of things that feel good to live with.", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.641	2026-12-04 07:23:31.644
5b8301ce-357b-46e7-87b9-7948050872f1	be281c4c-ff0c-4708-ba11-b4f6a9125b41	1	1	{"body": ["Glass pendants and contrasting materials bring character to a living space. Small details can change the feeling of a whole room."], "image": {"mobile": {"alt": "Coloured glass pendant lights above lounge seating", "mediaId": "7f3193a9-baa2-4dfe-914a-4c5af7c941a6", "decorative": false}, "desktop": {"alt": "Coloured glass pendant lights above lounge seating", "mediaId": "7f3193a9-baa2-4dfe-914a-4c5af7c941a6", "decorative": false}}, "title": "Light, colour and form", "excerpt": "Glass pendants and contrasting materials bring character to a living space. Small details can change the feeling of a whole room.", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.656	2026-12-04 07:23:31.658
a9afdfd7-bef7-47d6-977d-567f91d0e93d	f202930b-93a5-4647-aa8d-e2f839f157ce	1	1	{"body": ["Blue seating, green plants and a warm accent create a relaxed setting. Build a room around the pieces you enjoy every day."], "image": {"mobile": {"alt": "Blue modular sofa with orange cushions and houseplants", "mediaId": "a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7", "decorative": false}, "desktop": {"alt": "Blue modular sofa with orange cushions and houseplants", "mediaId": "a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7", "decorative": false}}, "title": "Colour for everyday living", "excerpt": "Blue seating, green plants and a warm accent create a relaxed setting. Build a room around the pieces you enjoy every day.", "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.67	2026-12-04 07:23:31.672
c2c6b39e-5a99-4933-bded-b6adb22d2a45	20768904-30f8-4fb6-85d9-7d97c76cad76	1	1	{"image": {"mobile": {"alt": "Cream rug with a geometric dark line pattern", "mediaId": "20b3ceef-b8ce-45d9-844e-c2634f96c535", "decorative": false}, "desktop": {"alt": "Cream rug with a geometric dark line pattern", "mediaId": "20b3ceef-b8ce-45d9-844e-c2634f96c535", "decorative": false}}, "title": "Lookbook", "metadata": [{"label": "Materials", "value": "Ceramic, glass, iron, wood"}, {"label": "Produced in", "value": "Canada, Italy, United States"}, {"label": "Categories", "value": "Decoration, lamp, furniture"}], "description": "The pieces stand out for their contemporary straight lines and imposing presence. Current, following the world trend of the great masters, the furniture stands out for its noble and innovative materials, composing sophisticated and exclusive environments.", "productRefs": [{"documentId": "9af45e2e-51aa-403b-b89b-5e01dfe83092", "revisionId": "6d528da4-cf40-455a-ab82-a8fb241cb889"}, {"documentId": "051a27f3-1198-48d9-b615-c23791227ade", "revisionId": "1105420c-f446-4015-8e0d-1d16d9f3055f"}, {"documentId": "1800602e-0737-46bc-a082-480ea8d1797b", "revisionId": "f635ddfd-2c35-44bc-bc41-5fb2edad3874"}, {"documentId": "848a8b1e-d171-4dc0-9bae-c30cc882232c", "revisionId": "6dd0329b-6542-4d96-926b-bc6b895039df"}, {"documentId": "3f320027-8abd-4288-91f9-b760ba80f76c", "revisionId": "9e719947-263e-42f2-8cc8-96706020ee88"}, {"documentId": "1d53333f-e7c2-4657-aac3-2c43733af9d7", "revisionId": "bf89be48-08c2-4328-87b0-25e4865e2238"}, {"documentId": "2ca12ff4-009e-409d-afa2-d4323f6f988a", "revisionId": "51db568c-eb44-4b5c-85d0-5092b2d952a3"}, {"documentId": "a11bcaf5-ad5e-4b91-bf71-c53f211b7b4a", "revisionId": "e173e956-da20-4267-91d0-4f2d4b03e961"}], "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.707	2026-12-04 07:23:31.713
5f7edbc1-a56b-4bb4-baae-451454bc2184	26ac31b9-680f-43cd-9df1-92d2fc344b72	1	1	{"seo": {"title": "Arusa | Timeless furniture", "description": "Seamless furniture with natural fabrics. Explore timeless pieces and considered details from Arusa."}, "name": "Arusa", "logos": {"footer": {"mobile": {"alt": "Arusa", "mediaId": "54c54c20-7576-493c-a522-61329ba88813", "decorative": false}, "desktop": {"alt": "Arusa", "mediaId": "9cb5e270-f546-47ce-a1fc-1e41348b9df7", "decorative": false}}, "header": {"mobile": {"alt": "Arusa", "mediaId": "7aed2d41-4802-4f24-82db-063f1f8c8a2a", "decorative": false}, "desktop": {"alt": "Arusa", "mediaId": "307b088a-c023-45b5-8564-4de1c23a10e0", "decorative": false}}}, "locale": "en", "navigation": [{"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, {"label": "About", "target": {"kind": "section", "sectionId": "about"}}, {"label": "Lookbook", "target": {"kind": "section", "sectionId": "lookbook"}}, {"label": "Stories", "target": {"kind": "section", "sectionId": "stories"}}], "footerGroups": [{"links": [{"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, {"label": "Lookbook", "target": {"kind": "section", "sectionId": "lookbook"}}, {"label": "Product highlight", "target": {"kind": "section", "sectionId": "highlight-title"}}], "title": "Explore"}, {"links": [{"label": "About us", "target": {"kind": "section", "sectionId": "about"}}, {"label": "Details", "target": {"kind": "section", "sectionId": "details"}}, {"label": "Reader stories", "target": {"kind": "section", "sectionId": "stories"}}, {"label": "Newsletter", "target": {"kind": "section", "sectionId": "newsletter"}}], "title": "Arusa"}], "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.727	2026-12-04 07:23:31.73
a310b4fb-5d8c-48bf-8629-7f611031dab6	d16118dc-d7f5-46df-8a89-5840c4c79d3c	1	1	{"sections": [{"id": "home", "data": {"cta": {"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, "video": {"mediaId": "219bd9ed-93c7-4a68-a8ab-7dc80a426bd1"}, "heading": [{"text": "Seamless ", "italic": false}, {"text": "furniture", "italic": true}, {"text": " with natural fabrics", "italic": false}]}, "type": "hero", "enabled": true}, {"id": "about", "data": {"cta": {"label": "Read about us", "target": {"kind": "brand-story"}}, "images": {"left-top": {"mobile": {"alt": "", "mediaId": "3407c002-1820-48e0-916b-74aa769c1bf0", "decorative": true}, "desktop": {"alt": "", "mediaId": "3407c002-1820-48e0-916b-74aa769c1bf0", "decorative": true}}, "right-top": {"mobile": {"alt": "", "mediaId": "3c595c5b-d062-484b-9a08-2d6afcbddead", "decorative": true}, "desktop": {"alt": "", "mediaId": "3c595c5b-d062-484b-9a08-2d6afcbddead", "decorative": true}}, "top-center": {"mobile": {"alt": "", "mediaId": "2bdfaa31-3167-4428-8233-074fc5ace353", "decorative": true}, "desktop": {"alt": "", "mediaId": "2bdfaa31-3167-4428-8233-074fc5ace353", "decorative": true}}, "left-bottom": {"mobile": {"alt": "", "mediaId": "48c3823b-e922-46f0-bb27-82d305d5a43a", "decorative": true}, "desktop": {"alt": "", "mediaId": "48c3823b-e922-46f0-bb27-82d305d5a43a", "decorative": true}}, "bottom-right": {"mobile": {"alt": "", "mediaId": "10a2e485-265d-4b13-9ca0-ced1f38f8ed9", "decorative": true}, "desktop": {"alt": "", "mediaId": "10a2e485-265d-4b13-9ca0-ced1f38f8ed9", "decorative": true}}, "right-middle": {"mobile": {"alt": "", "mediaId": "bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5", "decorative": true}, "desktop": {"alt": "", "mediaId": "bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5", "decorative": true}}}, "heading": [{"text": "Creating ", "italic": false}, {"text": "perfect", "italic": true}, {"text": " lines and imposing presence", "italic": false}], "description": "Developed the concept of exclusivity, a Arusa features timeless furniture, with natural fabrics, curved lines, plenty of mirrors and classic design, which can be incorporated into any decor project. The pieces enchant for their sobriety, to last for generations, faithful to the shapes of each period, with a touch of the present."}, "type": "intro", "enabled": true}, {"id": "collection", "data": {"cta": {"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, "title": "Enjoy our feature products", "productRefs": [{"documentId": "2d486036-9189-4a1a-93c2-e732db3cddf8", "revisionId": "3905820b-7dfb-4efd-b48f-861a1c981ca6"}, {"documentId": "d11cbc9a-60ac-4bbb-99cd-9a079a5b1cb2", "revisionId": "dc35edbc-ceb7-4607-9c08-680761af42a1"}, {"documentId": "99fdaa27-2bd3-4536-af03-1734a0918ee9", "revisionId": "c371f1b5-ff48-4023-8537-a1362fd29189"}, {"documentId": "bcf1fb24-0e55-4207-9524-6f51728a11b0", "revisionId": "064ca60d-d324-4a55-8b07-56b569653edd"}]}, "type": "featured-products", "enabled": true}, {"id": "highlight-title", "data": {"image": {"mobile": {"alt": "Cream sofa with cushions and a round wooden coffee table", "mediaId": "01f9c6a6-1f93-4211-8050-5ba8f8f65b68", "decorative": false}, "desktop": {"alt": "Cream sofa with cushions and a round wooden coffee table", "mediaId": "01f9c6a6-1f93-4211-8050-5ba8f8f65b68", "decorative": false}}, "title": "Native light chair", "productRef": {"documentId": "99fdaa27-2bd3-4536-af03-1734a0918ee9", "revisionId": "c371f1b5-ff48-4023-8537-a1362fd29189"}, "description": "Refinement Chair with Ripped Seat, made of retro Eucalyptus wood, of great resistance, Kiln dried, made with a spike system and painted with P.U. (Polyurethane) With its entire structure painted in wood, it offers a lot of elegance to your environment and when cleaning is very easy, as it is washable and light for movement. Enough of receiving visitors and not having a place to accommodate them. With the chair, your days as a host will be marked by a lot of elegance and sophistication."}, "type": "product-highlight", "enabled": true}, {"id": "lifestyle", "data": {"image": {"mobile": {"alt": "", "mediaId": "cc8529ff-3079-4e37-8bb1-bb113e794871", "decorative": true}, "desktop": {"alt": "", "mediaId": "cc8529ff-3079-4e37-8bb1-bb113e794871", "decorative": true}}, "productRefs": [{"documentId": "d40dbaff-3445-40db-896e-e56d700e5d7d", "revisionId": "518f1ed0-8029-4ab4-83b4-d60510514a71"}, {"documentId": "1f8a152b-c237-4da1-b6c6-86f893e74d25", "revisionId": "73a93ee4-65dc-4b44-885b-0dc6ac611d86"}]}, "type": "lifestyle", "enabled": true}, {"id": "lookbook", "data": {"cta": {"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, "lookbookRef": {"documentId": "20768904-30f8-4fb6-85d9-7d97c76cad76", "revisionId": "c2c6b39e-5a99-4933-bded-b6adb22d2a45"}}, "type": "lookbook", "enabled": true}, {"id": "details", "data": {"images": {"main": {"mobile": {"alt": "", "mediaId": "1222f2f3-9325-432c-8b75-47fbd302e177", "decorative": true}, "desktop": {"alt": "", "mediaId": "1222f2f3-9325-432c-8b75-47fbd302e177", "decorative": true}}, "inset": {"alt": "", "mediaId": "b6b73492-0d5c-4a58-b47b-20ad564744fd", "decorative": true}, "panorama": {"mobile": {"alt": "", "mediaId": "2ac81009-09b4-4c15-93c2-639958e45de3", "decorative": true}, "desktop": {"alt": "", "mediaId": "2ac81009-09b4-4c15-93c2-639958e45de3", "decorative": true}}, "secondaryTop": {"mobile": {"alt": "", "mediaId": "e9060238-17a2-480d-adfc-f913e8bb3c40", "decorative": true}, "desktop": {"alt": "", "mediaId": "e9060238-17a2-480d-adfc-f913e8bb3c40", "decorative": true}}, "secondaryBottom": {"mobile": {"alt": "", "mediaId": "6e931b1a-6128-4163-ae21-bb60d0f367b5", "decorative": true}, "desktop": {"alt": "", "mediaId": "6e931b1a-6128-4163-ae21-bb60d0f367b5", "decorative": true}}}, "eyebrow": "We are specialized in adornments, that bring charm to any environment.", "heading": [{"text": "Every detail matter", "italic": false}], "description": "There are multiples of high quality pieces, with styles that transition from classic to contemporary. An exclusive selection of lampshades, vases, murals, pillows, paintings and many gifts to compose great projects. In order selection, a mix of basic style, stricter customization and more compact dimensions, composing sophisticated and exclusive environments."}, "type": "details", "enabled": true}, {"id": "stories", "data": {"title": "Reader stories", "storyRefs": [{"documentId": "31151591-19f6-4f82-897d-66c77018c79e", "revisionId": "02e9c970-a4e1-400d-8331-3c2a1d4f7b3a"}, {"documentId": "be281c4c-ff0c-4708-ba11-b4f6a9125b41", "revisionId": "5b8301ce-357b-46e7-87b9-7948050872f1"}, {"documentId": "f202930b-93a5-4647-aa8d-e2f839f157ce", "revisionId": "a9afdfd7-bef7-47d6-977d-567f91d0e93d"}], "featuredStoryRef": {"documentId": "c59febf9-00ee-42c5-8d1a-b3d6bff571de", "revisionId": "49e001b4-f9fa-4e42-91fe-62ba51521ae6"}}, "type": "stories", "enabled": true}, {"id": "newsletter", "data": {"mode": "demo", "label": "Email address", "heading": [{"text": "Stay inspired", "italic": false}], "background": {"mobile": {"alt": "", "mediaId": "af99e4a7-0e13-4454-a233-2315f8e3c9ee", "decorative": true}, "desktop": {"alt": "", "mediaId": "af99e4a7-0e13-4454-a233-2315f8e3c9ee", "decorative": true}}, "buttonLabel": "Subscribe", "description": "Discover new pieces, considered spaces and stories from Arusa.", "placeholder": "you@example.com"}, "type": "newsletter", "enabled": true}], "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:23:31.77	2026-12-04 07:23:31.782
38a6ad92-06fe-4c90-8f4b-db375938efb0	d16118dc-d7f5-46df-8a89-5840c4c79d3c	2	1	{"sections": [{"id": "home", "data": {"cta": {"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, "video": {"mediaId": "219bd9ed-93c7-4a68-a8ab-7dc80a426bd1"}, "heading": [{"text": "Seamless ", "italic": false}, {"text": "furniture", "italic": true}, {"text": " with natural fabrics", "italic": false}]}, "type": "hero", "enabled": true}, {"id": "about", "data": {"cta": {"label": "Read about us", "target": {"kind": "brand-story"}}, "images": {"left-top": {"mobile": {"alt": "", "mediaId": "3407c002-1820-48e0-916b-74aa769c1bf0", "decorative": true}, "desktop": {"alt": "", "mediaId": "3407c002-1820-48e0-916b-74aa769c1bf0", "decorative": true}}, "right-top": {"mobile": {"alt": "", "mediaId": "3c595c5b-d062-484b-9a08-2d6afcbddead", "decorative": true}, "desktop": {"alt": "", "mediaId": "3c595c5b-d062-484b-9a08-2d6afcbddead", "decorative": true}}, "top-center": {"mobile": {"alt": "", "mediaId": "2bdfaa31-3167-4428-8233-074fc5ace353", "decorative": true}, "desktop": {"alt": "", "mediaId": "2bdfaa31-3167-4428-8233-074fc5ace353", "decorative": true}}, "left-bottom": {"mobile": {"alt": "", "mediaId": "48c3823b-e922-46f0-bb27-82d305d5a43a", "decorative": true}, "desktop": {"alt": "", "mediaId": "48c3823b-e922-46f0-bb27-82d305d5a43a", "decorative": true}}, "bottom-right": {"mobile": {"alt": "", "mediaId": "10a2e485-265d-4b13-9ca0-ced1f38f8ed9", "decorative": true}, "desktop": {"alt": "", "mediaId": "10a2e485-265d-4b13-9ca0-ced1f38f8ed9", "decorative": true}}, "right-middle": {"mobile": {"alt": "", "mediaId": "bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5", "decorative": true}, "desktop": {"alt": "", "mediaId": "bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5", "decorative": true}}}, "heading": [{"text": "Creating ", "italic": false}, {"text": "perfect", "italic": true}, {"text": " lines and imposing presence", "italic": false}], "description": "Developed the concept of exclusivity, a Arusa features timeless furniture, with natural fabrics, curved lines, plenty of mirrors and classic design, which can be incorporated into any decor project. The pieces enchant for their sobriety, to last for generations, faithful to the shapes of each period, with a touch of the present."}, "type": "intro", "enabled": true}, {"id": "collection", "data": {"cta": {"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, "title": "Enjoy our feature products", "productRefs": [{"documentId": "2d486036-9189-4a1a-93c2-e732db3cddf8", "revisionId": "3905820b-7dfb-4efd-b48f-861a1c981ca6"}, {"documentId": "d11cbc9a-60ac-4bbb-99cd-9a079a5b1cb2", "revisionId": "dc35edbc-ceb7-4607-9c08-680761af42a1"}, {"documentId": "99fdaa27-2bd3-4536-af03-1734a0918ee9", "revisionId": "c371f1b5-ff48-4023-8537-a1362fd29189"}, {"documentId": "bcf1fb24-0e55-4207-9524-6f51728a11b0", "revisionId": "064ca60d-d324-4a55-8b07-56b569653edd"}]}, "type": "featured-products", "enabled": true}, {"id": "highlight-title", "data": {"image": {"mobile": {"alt": "Cream sofa with cushions and a round wooden coffee table", "mediaId": "01f9c6a6-1f93-4211-8050-5ba8f8f65b68", "decorative": false}, "desktop": {"alt": "Cream sofa with cushions and a round wooden coffee table", "mediaId": "01f9c6a6-1f93-4211-8050-5ba8f8f65b68", "decorative": false}}, "title": "Native light chair", "productRef": {"documentId": "99fdaa27-2bd3-4536-af03-1734a0918ee9", "revisionId": "c371f1b5-ff48-4023-8537-a1362fd29189"}, "description": "Refinement Chair with Ripped Seat, made of retro Eucalyptus wood, of great resistance, Kiln dried, made with a spike system and painted with P.U. (Polyurethane) With its entire structure painted in wood, it offers a lot of elegance to your environment and when cleaning is very easy, as it is washable and light for movement. Enough of receiving visitors and not having a place to accommodate them. With the chair, your days as a host will be marked by a lot of elegance and sophistication."}, "type": "product-highlight", "enabled": true}, {"id": "lifestyle", "data": {"image": {"mobile": {"alt": "", "mediaId": "cc8529ff-3079-4e37-8bb1-bb113e794871", "decorative": true}, "desktop": {"alt": "", "mediaId": "cc8529ff-3079-4e37-8bb1-bb113e794871", "decorative": true}}, "productRefs": [{"documentId": "d40dbaff-3445-40db-896e-e56d700e5d7d", "revisionId": "518f1ed0-8029-4ab4-83b4-d60510514a71"}, {"documentId": "1f8a152b-c237-4da1-b6c6-86f893e74d25", "revisionId": "73a93ee4-65dc-4b44-885b-0dc6ac611d86"}]}, "type": "lifestyle", "enabled": true}, {"id": "lookbook", "data": {"cta": {"label": "Shop all", "target": {"kind": "section", "sectionId": "collection"}}, "lookbookRef": {"documentId": "20768904-30f8-4fb6-85d9-7d97c76cad76", "revisionId": "c2c6b39e-5a99-4933-bded-b6adb22d2a45"}}, "type": "lookbook", "enabled": true}, {"id": "details", "data": {"images": {"main": {"mobile": {"alt": "", "mediaId": "1222f2f3-9325-432c-8b75-47fbd302e177", "decorative": true}, "desktop": {"alt": "", "mediaId": "1222f2f3-9325-432c-8b75-47fbd302e177", "decorative": true}}, "inset": {"alt": "", "mediaId": "b6b73492-0d5c-4a58-b47b-20ad564744fd", "decorative": true}, "panorama": {"mobile": {"alt": "", "mediaId": "2ac81009-09b4-4c15-93c2-639958e45de3", "decorative": true}, "desktop": {"alt": "", "mediaId": "2ac81009-09b4-4c15-93c2-639958e45de3", "decorative": true}}, "secondaryTop": {"mobile": {"alt": "", "mediaId": "e9060238-17a2-480d-adfc-f913e8bb3c40", "decorative": true}, "desktop": {"alt": "", "mediaId": "e9060238-17a2-480d-adfc-f913e8bb3c40", "decorative": true}}, "secondaryBottom": {"mobile": {"alt": "", "mediaId": "6e931b1a-6128-4163-ae21-bb60d0f367b5", "decorative": true}, "desktop": {"alt": "", "mediaId": "6e931b1a-6128-4163-ae21-bb60d0f367b5", "decorative": true}}}, "eyebrow": "We are specialized in adornments, that bring charm to any environment.", "heading": [{"text": "Every detail matter", "italic": false}], "description": "There are multiples of high quality pieces, with styles that transition from classic to contemporary. An exclusive selection of lampshades, vases, murals, pillows, paintings and many gifts to compose great projects. In order selection, a mix of basic style, stricter customization and more compact dimensions, composing sophisticated and exclusive environments."}, "type": "details", "enabled": true}, {"id": "stories", "data": {"title": "Reader stories", "storyRefs": [{"documentId": "31151591-19f6-4f82-897d-66c77018c79e", "revisionId": "02e9c970-a4e1-400d-8331-3c2a1d4f7b3a"}, {"documentId": "be281c4c-ff0c-4708-ba11-b4f6a9125b41", "revisionId": "5b8301ce-357b-46e7-87b9-7948050872f1"}, {"documentId": "f202930b-93a5-4647-aa8d-e2f839f157ce", "revisionId": "a9afdfd7-bef7-47d6-977d-567f91d0e93d"}], "featuredStoryRef": {"documentId": "c59febf9-00ee-42c5-8d1a-b3d6bff571de", "revisionId": "49e001b4-f9fa-4e42-91fe-62ba51521ae6"}}, "type": "stories", "enabled": true}, {"id": "newsletter", "data": {"mode": "demo", "label": "Email address", "heading": [{"text": "Stay inspired", "italic": false}], "background": {"mobile": {"alt": "", "mediaId": "af99e4a7-0e13-4454-a233-2315f8e3c9ee", "decorative": true}, "desktop": {"alt": "", "mediaId": "af99e4a7-0e13-4454-a233-2315f8e3c9ee", "decorative": true}}, "buttonLabel": "Subscribe", "description": "Discover new pieces, considered spaces and stories from Arusa.", "placeholder": "you@example.com"}, "type": "newsletter", "enabled": true}], "schemaVersion": 1}	f	fd680266-5f29-405e-8757-46510def5437	2026-12-05 07:02:51.068	2026-12-05 07:02:51.128
\.


--
-- Data for Name: MediaAsset; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."MediaAsset" (id, "legacyKey", kind, driver, status, "stagingKey", "storageKey", "sourcePath", "mimeType", bytes, checksum, width, height, "durationMs", "trustedSvg", "archivedAt", "createdById", "createdAt", "updatedAt", label) FROM stdin;
10a2e485-265d-4b13-9ca0-ced1f38f8ed9	seed:media:/arusa/images/intro-bottom-right.png	IMAGE	LOCAL	READY	\N	media/10a2e485-265d-4b13-9ca0-ced1f38f8ed9.png	\N	image/png	2182141	7e4d3cc5e84557d5ac96fc4aa9d236f113b74523a3fbd15592910d4b575b2af7	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:28.993	2026-12-04 07:17:29.02	intro-bottom-right.png
af99e4a7-0e13-4454-a233-2315f8e3c9ee	seed:media:/arusa/images/newsletter-background.png	IMAGE	LOCAL	READY	\N	media/af99e4a7-0e13-4454-a233-2315f8e3c9ee.png	\N	image/png	1791668	f5b9a81224a59fb1a0d0bfd7534bb7ebb60f989d306d66ab0933314b219b0c82	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.217	2026-12-04 07:17:29.223	newsletter-background.png
cc8529ff-3079-4e37-8bb1-bb113e794871	seed:media:/arusa/images/lifestyle-background.png	IMAGE	LOCAL	READY	\N	media/cc8529ff-3079-4e37-8bb1-bb113e794871.png	\N	image/png	1096991	74588a94316c847f54cdceb170db60b4475db5ce6d22d08b1d7dd0c04015246d	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.315	2026-12-04 07:17:29.321	lifestyle-background.png
01f9c6a6-1f93-4211-8050-5ba8f8f65b68	seed:media:/arusa/images/native-light-chair-highlight.png	IMAGE	LOCAL	READY	\N	media/01f9c6a6-1f93-4211-8050-5ba8f8f65b68.png	\N	image/png	2117247	0151cfec04fc464b9db86a7e6b07995ceb141ba4cb412e8a9f442010a5d296f8	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.439	2026-12-04 07:17:29.449	native-light-chair-highlight.png
2bdfaa31-3167-4428-8233-074fc5ace353	seed:media:/arusa/images/intro-top-center.png	IMAGE	LOCAL	READY	\N	media/2bdfaa31-3167-4428-8233-074fc5ace353.png	\N	image/png	1105631	1a124ea492e96f3fb79e3b3effb04dc052eac0c4699cc762dfe470dc5197eb96	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.567	2026-12-04 07:17:29.573	intro-top-center.png
3407c002-1820-48e0-916b-74aa769c1bf0	seed:media:/arusa/images/intro-left-top.png	IMAGE	LOCAL	READY	\N	media/3407c002-1820-48e0-916b-74aa769c1bf0.png	\N	image/png	1420840	59951bdd377a569f0f7c1693639bae47027e2065f154c8036d8dbfd881e6a20f	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.671	2026-12-04 07:17:29.677	intro-left-top.png
48c3823b-e922-46f0-bb27-82d305d5a43a	seed:media:/arusa/images/intro-left-bottom.png	IMAGE	LOCAL	READY	\N	media/48c3823b-e922-46f0-bb27-82d305d5a43a.png	\N	image/png	1865341	4eab9ba9f797d18f8a863803451ea117f9f2d8189e194c39654f856bca061298	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.776	2026-12-04 07:17:29.781	intro-left-bottom.png
3c595c5b-d062-484b-9a08-2d6afcbddead	seed:media:/arusa/images/intro-right-top.png	IMAGE	LOCAL	READY	\N	media/3c595c5b-d062-484b-9a08-2d6afcbddead.png	\N	image/png	3119455	172a44a5904ffa1884a0c80500f28debe1bf861ba8d723dcc8d0fa9699f7aec9	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:29.901	2026-12-04 07:17:29.916	intro-right-top.png
bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	seed:media:/arusa/images/intro-right-middle.png	IMAGE	LOCAL	READY	\N	media/bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5.png	\N	image/png	1306413	d21c757b40947f7b6a72f81fc5c8b8a040c9a80483c5c1920a30a11a2b2ae1e9	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.031	2026-12-04 07:17:30.036	intro-right-middle.png
ce700bf5-cd10-48be-942b-8631f3d51a73	seed:media:/arusa/images/featured-native-iron-chair.png	IMAGE	LOCAL	READY	\N	media/ce700bf5-cd10-48be-942b-8631f3d51a73.png	\N	image/png	130156	b4d6c5a8063e3c05234683d2f2d8c1011e94dba30982acc186640157f73db8a7	800	800	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.083	2026-12-04 07:17:30.087	featured-native-iron-chair.png
490282d1-5605-4e42-b3f9-afa95ec103ca	seed:media:/arusa/images/featured-century-dashe.png	IMAGE	LOCAL	READY	\N	media/490282d1-5605-4e42-b3f9-afa95ec103ca.png	\N	image/png	82660	8a0817f1d8e7979684ed6238f168046490416cfafed3c67bc24342d9f06678d5	800	800	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.137	2026-12-04 07:17:30.141	featured-century-dashe.png
70e86a9b-f2e7-45aa-ba25-281b0238871f	seed:media:/arusa/images/featured-native-light-chair.png	IMAGE	LOCAL	READY	\N	media/70e86a9b-f2e7-45aa-ba25-281b0238871f.png	\N	image/png	379339	97a67db68bcad4b4f57382675514ef1b9ebddbb9fd054573e326843e9074effa	800	800	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.195	2026-12-04 07:17:30.198	featured-native-light-chair.png
3c95c6c5-cefb-442d-9cf3-1bd499dd6790	seed:media:/arusa/images/featured-paola-wood-lamp.png	IMAGE	LOCAL	READY	\N	media/3c95c6c5-cefb-442d-9cf3-1bd499dd6790.png	\N	image/png	180831	ec30c589e1c6a1ceb4134771e620d9848639749ec287f1053563e1f7e8a68ddb	800	800	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.241	2026-12-04 07:17:30.244	featured-paola-wood-lamp.png
634cec28-acde-4cbe-9ba6-a10c16b33824	seed:media:/arusa/images/lookbook-product-05.png	IMAGE	LOCAL	READY	\N	media/634cec28-acde-4cbe-9ba6-a10c16b33824.png	\N	image/png	111479	da72e105706a67cd88611559415701dcf5df6db8228dde250830deea9f119fe7	960	960	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.289	2026-12-04 07:17:30.292	lookbook-product-05.png
8a94ade4-61eb-4a0a-a411-9a00ae83bd9b	seed:media:/arusa/images/lookbook-product-06.png	IMAGE	LOCAL	READY	\N	media/8a94ade4-61eb-4a0a-a411-9a00ae83bd9b.png	\N	image/png	349352	af57c6694d8254345121b79127640ecb7714e51bb11a2292b3cf1ac96dff5f26	960	960	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.354	2026-12-04 07:17:30.39	lookbook-product-06.png
394cb5c7-35fd-4ddb-901f-2ba1831c973c	seed:media:/arusa/images/lookbook-product-07.png	IMAGE	LOCAL	READY	\N	media/394cb5c7-35fd-4ddb-901f-2ba1831c973c.png	\N	image/png	246672	12ad6c3899e5cef0f59d2442fa01e7d77f960d08ff3b67a90d432deed416cd71	864	864	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.442	2026-12-04 07:17:30.446	lookbook-product-07.png
08abf48b-aa3e-49dc-ab76-6dd09289b717	seed:media:/arusa/images/lookbook-product-08.png	IMAGE	LOCAL	READY	\N	media/08abf48b-aa3e-49dc-ab76-6dd09289b717.png	\N	image/png	146541	7da56d7c201ef6d7e8724ff8f5669d93e750133336e1682c7ca167a6a211a333	864	864	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.509	2026-12-04 07:17:30.517	lookbook-product-08.png
f13b495b-6cac-4fb7-b9e2-0ef60ff939ae	seed:media:/arusa/images/iglenix-vase.png	IMAGE	LOCAL	READY	\N	media/f13b495b-6cac-4fb7-b9e2-0ef60ff939ae.png	\N	image/png	499769	7b993099baeb917143c2bcf749792ce5f2e19fc7fd83c2099f15e7373b430573	960	960	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.59	2026-12-04 07:17:30.594	iglenix-vase.png
a4df576d-9f86-4488-b838-bf2474772e5d	seed:media:/arusa/images/atajux-lamp.png	IMAGE	LOCAL	READY	\N	media/a4df576d-9f86-4488-b838-bf2474772e5d.png	\N	image/png	89808	78aa08a03c44f2dbe0d832d7fb01a8ba69234f251f3de0e9d6ea7fa58e330d37	960	960	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.641	2026-12-04 07:17:30.644	atajux-lamp.png
20b3ceef-b8ce-45d9-844e-c2634f96c535	seed:media:/arusa/images/lookbook-main.png	IMAGE	LOCAL	READY	\N	media/20b3ceef-b8ce-45d9-844e-c2634f96c535.png	\N	image/png	353055	96517f42cd31145bf9b4792066a1a3c04b7a4d24162dc91070eb675458c6d0ad	864	864	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.697	2026-12-04 07:17:30.704	lookbook-main.png
b6379a3a-35c0-42a7-abfe-ebeda93b61d9	seed:media:/arusa/images/lookbook-product-01.png	IMAGE	LOCAL	READY	\N	media/b6379a3a-35c0-42a7-abfe-ebeda93b61d9.png	\N	image/png	104712	4783ae0be9b6b1650b38c1d8615b96b25827d21c24b619645ecc1d193a5599c5	960	960	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.759	2026-12-04 07:17:30.763	lookbook-product-01.png
f4ef210e-e4bc-47d1-8782-7eee0e477717	seed:media:/arusa/images/lookbook-product-02.png	IMAGE	LOCAL	READY	\N	media/f4ef210e-e4bc-47d1-8782-7eee0e477717.png	\N	image/png	334808	1ad8e06a3225d7b22757c56e8c1ab487db8d81a067e2ebdba5b7781faa2f7ef1	800	800	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.809	2026-12-04 07:17:30.813	lookbook-product-02.png
57ffe946-9d3f-4d28-ab48-5c0c301ad647	seed:media:/arusa/images/lookbook-product-03.png	IMAGE	LOCAL	READY	\N	media/57ffe946-9d3f-4d28-ab48-5c0c301ad647.png	\N	image/png	110763	2de5a1e7401fdbd96b8cca83d8b97303b97fbe51e5e5eaef33a1dc3294e1c19f	800	800	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.859	2026-12-04 07:17:30.864	lookbook-product-03.png
2ac81009-09b4-4c15-93c2-639958e45de3	seed:media:/arusa/images/details-panorama.png	IMAGE	LOCAL	READY	\N	media/2ac81009-09b4-4c15-93c2-639958e45de3.png	\N	image/png	1366319	7b2782395b3c088b8cb758161ece487587879116a5d72405a450d76238315a06	2250	1500	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:30.988	2026-12-04 07:17:30.994	details-panorama.png
b6b73492-0d5c-4a58-b47b-20ad564744fd	seed:media:/arusa/images/details-inset.png	IMAGE	LOCAL	READY	\N	media/b6b73492-0d5c-4a58-b47b-20ad564744fd.png	\N	image/png	482051	6949e9ce3e8c73d28a860ca4dd010051060bd4a2411aaf53641ecb35bbdcd9d5	1000	1500	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:31.071	2026-12-04 07:17:31.076	details-inset.png
1222f2f3-9325-432c-8b75-47fbd302e177	seed:media:/arusa/images/details-main.png	IMAGE	LOCAL	READY	\N	media/1222f2f3-9325-432c-8b75-47fbd302e177.png	\N	image/png	2271275	b066e3393c44aa1b25760aba936b654f5c1e921a46abb094436ca2f02c134561	2250	1500	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:31.218	2026-12-04 07:17:31.226	details-main.png
e9060238-17a2-480d-adfc-f913e8bb3c40	seed:media:/arusa/images/details-secondary-top.png	IMAGE	LOCAL	READY	\N	media/e9060238-17a2-480d-adfc-f913e8bb3c40.png	\N	image/png	761277	efbac9b151225880911a4af9e577989d9e54320432b8f9f21feda63efe394182	1000	1500	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:31.306	2026-12-04 07:17:31.312	details-secondary-top.png
6e931b1a-6128-4163-ae21-bb60d0f367b5	seed:media:/arusa/images/details-secondary-bottom.png	IMAGE	LOCAL	READY	\N	media/6e931b1a-6128-4163-ae21-bb60d0f367b5.png	\N	image/png	15934991	06e440fbca42ff6c6e5d14f49a490da79d619b426eb162229e51d5485ee081cb	4096	2731	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:31.776	2026-12-04 07:17:31.805	details-secondary-bottom.png
054e1de7-404b-4e71-ae63-38d0d7bc63c6	seed:media:/arusa/images/reader-story-feature.png	IMAGE	LOCAL	READY	\N	media/054e1de7-404b-4e71-ae63-38d0d7bc63c6.png	\N	image/png	1263798	d8e6f9238d196952a4a2699864aec5dd32ff5cdcc914f3d7d08aef156b33c318	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:31.894	2026-12-04 07:17:31.899	reader-story-feature.png
7f3193a9-baa2-4dfe-914a-4c5af7c941a6	seed:media:/arusa/images/reader-story-02.png	IMAGE	LOCAL	READY	\N	media/7f3193a9-baa2-4dfe-914a-4c5af7c941a6.png	\N	image/png	760461	9f1881d77599d66712e926a5c3eb396a5da7130afe0c15cf73fb5427b3e4d6a7	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:31.989	2026-12-04 07:17:31.993	reader-story-02.png
a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7	seed:media:/arusa/images/reader-story-03.png	IMAGE	LOCAL	READY	\N	media/a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7.png	\N	image/png	2564603	c9310f78d396176a2f07080988126255912d2042865c7dd2ee0b8152c40acfca	1964	1309	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.09	2026-12-04 07:17:32.097	reader-story-03.png
54ff29a3-0a2f-49a3-b47d-797dbd000b80	seed:media:/arusa/images/reader-story-mobile-feature.png	IMAGE	LOCAL	READY	\N	media/54ff29a3-0a2f-49a3-b47d-797dbd000b80.png	\N	image/png	2567211	6a52dc0d633a305b11019520ad88dd51cc2231f2d12cec1b90351ab0868deb0a	2254	1500	\N	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.214	2026-12-04 07:17:32.22	reader-story-mobile-feature.png
f5e922a7-bd43-46ec-88d9-65fec6477f8d	seed:media:/arusa/vectors/menu-desktop.svg	IMAGE	LOCAL	READY	\N	media/f5e922a7-bd43-46ec-88d9-65fec6477f8d.svg	\N	image/svg+xml	387	a793b1f875a45190091b9182a0550bce8aa6ef271857742bb69dfef87f6df908	27	11	\N	t	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.226	2026-12-04 07:17:32.229	menu-desktop.svg
307b088a-c023-45b5-8564-4de1c23a10e0	seed:media:/arusa/vectors/logo-header-desktop.svg	IMAGE	LOCAL	READY	\N	media/307b088a-c023-45b5-8564-4de1c23a10e0.svg	\N	image/svg+xml	4491	788213dcebeed613efa71a912d6d7b1e76fd1e8f3b9fb98e8b236c7886a2dc04	117	19	\N	t	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.235	2026-12-04 07:17:32.237	logo-header-desktop.svg
c8395c22-0ea4-4e9c-9344-16f8bd8af615	seed:media:/arusa/vectors/menu-mobile.svg	IMAGE	LOCAL	READY	\N	media/c8395c22-0ea4-4e9c-9344-16f8bd8af615.svg	\N	image/svg+xml	387	a793b1f875a45190091b9182a0550bce8aa6ef271857742bb69dfef87f6df908	27	11	\N	t	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.243	2026-12-04 07:17:32.245	menu-mobile.svg
7aed2d41-4802-4f24-82db-063f1f8c8a2a	seed:media:/arusa/vectors/logo-header-mobile.svg	IMAGE	LOCAL	READY	\N	media/7aed2d41-4802-4f24-82db-063f1f8c8a2a.svg	\N	image/svg+xml	4491	788213dcebeed613efa71a912d6d7b1e76fd1e8f3b9fb98e8b236c7886a2dc04	117	19	\N	t	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.253	2026-12-04 07:17:32.256	logo-header-mobile.svg
9cb5e270-f546-47ce-a1fc-1e41348b9df7	seed:media:/arusa/vectors/logo-footer-desktop.svg	IMAGE	LOCAL	READY	\N	media/9cb5e270-f546-47ce-a1fc-1e41348b9df7.svg	\N	image/svg+xml	4588	abf433e5ad5857fa05fb446d23a965970b4f55dc1bc50b15467377c16b0fedaa	1359	220	\N	t	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.262	2026-12-04 07:17:32.265	logo-footer-desktop.svg
54c54c20-7576-493c-a522-61329ba88813	seed:media:/arusa/vectors/logo-footer-mobile.svg	IMAGE	LOCAL	READY	\N	media/54c54c20-7576-493c-a522-61329ba88813.svg	\N	image/svg+xml	4563	7987dfea3a1ddcc58c7f03c79ddf7be128f55fafeb318209015b63cefc8a41ea	343	56	\N	t	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.271	2026-12-04 07:17:32.275	logo-footer-mobile.svg
219bd9ed-93c7-4a68-a8ab-7dc80a426bd1	seed:media:/arusa/videos/hero.mp4	VIDEO	LOCAL	READY	\N	media/219bd9ed-93c7-4a68-a8ab-7dc80a426bd1.mp4	\N	video/mp4	6733261	fd04112e184519ec5a235ed1206e222480a858303c17abc50d50f43a85bb37df	1920	1080	15015	f	\N	fd680266-5f29-405e-8757-46510def5437	2026-12-04 07:17:32.439	2026-12-04 07:17:32.454	hero.mp4
\.


--
-- Data for Name: RateLimit; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."RateLimit" (id, key, count, "lastRequest") FROM stdin;
85e7sgFaKF021y0Oa6QmFZ0SdOYLKx6i	0000:0000:0000:0000:0000:0000:0000:0000|/sign-in/email	1	1796371942195
4kaVSgGq7EN0jL4q3xMEPGuh3PdKv5tL	0000:0000:0000:0000:0000:0000:0000:0000|/sign-out	1	1796371944637
\.


--
-- Data for Name: ReleaseRevision; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."ReleaseRevision" (id, "releaseId", "documentId", "revisionId") FROM stdin;
\.


--
-- Data for Name: RevisionMediaUsage; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."RevisionMediaUsage" (id, "revisionId", "mediaId", "fieldPath", "position") FROM stdin;
ecf5e09c-c2a6-40c2-a1e2-a62988e1a1e1	3905820b-7dfb-4efd-b48f-861a1c981ca6	ce700bf5-cd10-48be-942b-8631f3d51a73	image	0
c4460333-57ee-4876-b82a-70757dbb0d1e	dc35edbc-ceb7-4607-9c08-680761af42a1	490282d1-5605-4e42-b3f9-afa95ec103ca	image	0
1519e175-c142-431f-a89b-b01b085970ce	c371f1b5-ff48-4023-8537-a1362fd29189	70e86a9b-f2e7-45aa-ba25-281b0238871f	image	0
cb5464c6-01d9-4dfb-a974-ee7ff225ec52	064ca60d-d324-4a55-8b07-56b569653edd	3c95c6c5-cefb-442d-9cf3-1bd499dd6790	image	0
11aa2b02-d4fe-4133-8fc9-e95c472bbcc4	518f1ed0-8029-4ab4-83b4-d60510514a71	f13b495b-6cac-4fb7-b9e2-0ef60ff939ae	image	0
d9069167-fd77-4ba1-8611-3840ded3e8df	73a93ee4-65dc-4b44-885b-0dc6ac611d86	a4df576d-9f86-4488-b838-bf2474772e5d	image	0
bd5b8c06-fbce-44b4-8e01-d8e85f7e1a74	6d528da4-cf40-455a-ab82-a8fb241cb889	b6379a3a-35c0-42a7-abfe-ebeda93b61d9	image	0
42c2b9e1-c83e-4c0f-8602-5c98383574e6	1105420c-f446-4015-8e0d-1d16d9f3055f	f4ef210e-e4bc-47d1-8782-7eee0e477717	image	0
b0385ac2-442e-46d6-9d90-124945a59f6a	f635ddfd-2c35-44bc-bc41-5fb2edad3874	57ffe946-9d3f-4d28-ab48-5c0c301ad647	image	0
ea72050e-2c37-458c-9c0a-110f9ef61fe8	6dd0329b-6542-4d96-926b-bc6b895039df	a4df576d-9f86-4488-b838-bf2474772e5d	image	0
39fbef81-9f59-4548-8c1d-c9a0f8e09d2a	9e719947-263e-42f2-8cc8-96706020ee88	634cec28-acde-4cbe-9ba6-a10c16b33824	image	0
8c22d608-e48c-447f-a89b-ce465a652665	bf89be48-08c2-4328-87b0-25e4865e2238	8a94ade4-61eb-4a0a-a411-9a00ae83bd9b	image	0
6b61fdd0-4bc7-4e64-9d72-9c79ad84ecf4	51db568c-eb44-4b5c-85d0-5092b2d952a3	394cb5c7-35fd-4ddb-901f-2ba1831c973c	image	0
0dd44961-6aec-4353-ae14-21eec768545e	e173e956-da20-4267-91d0-4f2d4b03e961	08abf48b-aa3e-49dc-ab76-6dd09289b717	image	0
3619fdd3-8186-4abc-be2d-4e0073767c1f	49e001b4-f9fa-4e42-91fe-62ba51521ae6	054e1de7-404b-4e71-ae63-38d0d7bc63c6	image.desktop	0
ef40f1c3-5355-4f35-abc4-95ac8b4ac809	49e001b4-f9fa-4e42-91fe-62ba51521ae6	54ff29a3-0a2f-49a3-b47d-797dbd000b80	image.mobile	0
3310e9df-9b65-4699-a494-77591d83611f	02e9c970-a4e1-400d-8331-3c2a1d4f7b3a	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	image.desktop	0
1d3ce3cb-2246-4bb7-89a8-803c0e6d4042	02e9c970-a4e1-400d-8331-3c2a1d4f7b3a	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	image.mobile	0
383ef740-3f06-4d2e-a508-25cd2c37a7d5	5b8301ce-357b-46e7-87b9-7948050872f1	7f3193a9-baa2-4dfe-914a-4c5af7c941a6	image.desktop	0
a782db71-3086-4c4b-9d1b-4f15d171f0a5	5b8301ce-357b-46e7-87b9-7948050872f1	7f3193a9-baa2-4dfe-914a-4c5af7c941a6	image.mobile	0
2fbdcc04-d968-4c7e-b91f-d101f18ee80b	a9afdfd7-bef7-47d6-977d-567f91d0e93d	a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7	image.desktop	0
89ea343f-0204-4e39-b012-f3ab1704fd43	a9afdfd7-bef7-47d6-977d-567f91d0e93d	a5ad4f17-4ef6-4e6c-865d-25cf464a3bf7	image.mobile	0
917d30cf-68e6-4469-b1ef-44cf8f5412f7	c2c6b39e-5a99-4933-bded-b6adb22d2a45	20b3ceef-b8ce-45d9-844e-c2634f96c535	image.desktop	0
256918fd-e4ec-461a-bf65-559e725b3d0b	c2c6b39e-5a99-4933-bded-b6adb22d2a45	20b3ceef-b8ce-45d9-844e-c2634f96c535	image.mobile	0
0be60cea-dbb3-4e60-8c54-1310c46b2be1	5f7edbc1-a56b-4bb4-baae-451454bc2184	307b088a-c023-45b5-8564-4de1c23a10e0	logos.header.desktop	0
465adb37-0d13-4eba-a845-1a91a669afad	5f7edbc1-a56b-4bb4-baae-451454bc2184	7aed2d41-4802-4f24-82db-063f1f8c8a2a	logos.header.mobile	0
ef0e0c57-bb6e-464d-b265-2d700f46df9f	5f7edbc1-a56b-4bb4-baae-451454bc2184	9cb5e270-f546-47ce-a1fc-1e41348b9df7	logos.footer.desktop	0
477140a6-8656-4262-b313-a03120d0f506	5f7edbc1-a56b-4bb4-baae-451454bc2184	54c54c20-7576-493c-a522-61329ba88813	logos.footer.mobile	0
2a04c221-fde1-4554-98b9-4cf14409e969	a310b4fb-5d8c-48bf-8629-7f611031dab6	219bd9ed-93c7-4a68-a8ab-7dc80a426bd1	sections.0.data.video	0
2ef05a22-ec3c-4b50-bc66-9de1d619e7c2	a310b4fb-5d8c-48bf-8629-7f611031dab6	2bdfaa31-3167-4428-8233-074fc5ace353	sections.1.data.images.top-center.desktop	0
e0bc125a-8454-42aa-92f1-d0cef71f3206	a310b4fb-5d8c-48bf-8629-7f611031dab6	2bdfaa31-3167-4428-8233-074fc5ace353	sections.1.data.images.top-center.mobile	0
af33daf0-f301-49d5-8010-8b73050029c9	a310b4fb-5d8c-48bf-8629-7f611031dab6	3407c002-1820-48e0-916b-74aa769c1bf0	sections.1.data.images.left-top.desktop	0
46e49555-1fb2-465c-b9f5-8f8901df7d3c	a310b4fb-5d8c-48bf-8629-7f611031dab6	3407c002-1820-48e0-916b-74aa769c1bf0	sections.1.data.images.left-top.mobile	0
c68861ef-27fc-41df-98c4-d75287fec2eb	a310b4fb-5d8c-48bf-8629-7f611031dab6	48c3823b-e922-46f0-bb27-82d305d5a43a	sections.1.data.images.left-bottom.desktop	0
9b7be513-ac96-40e5-bba0-8bbe98de666b	a310b4fb-5d8c-48bf-8629-7f611031dab6	48c3823b-e922-46f0-bb27-82d305d5a43a	sections.1.data.images.left-bottom.mobile	0
34a9ff76-94e0-4d73-b17e-cf1e622ec635	a310b4fb-5d8c-48bf-8629-7f611031dab6	3c595c5b-d062-484b-9a08-2d6afcbddead	sections.1.data.images.right-top.desktop	0
eef5ac8f-df55-44dd-9368-7677d9ef9ba2	a310b4fb-5d8c-48bf-8629-7f611031dab6	3c595c5b-d062-484b-9a08-2d6afcbddead	sections.1.data.images.right-top.mobile	0
166432e2-bec2-4ca1-8097-9e03a379cb56	a310b4fb-5d8c-48bf-8629-7f611031dab6	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	sections.1.data.images.right-middle.desktop	0
7d46ba6a-f856-4a95-8ba9-21abe6e89825	a310b4fb-5d8c-48bf-8629-7f611031dab6	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	sections.1.data.images.right-middle.mobile	0
fbe00ae4-1e3a-4f4a-a44c-035234366357	a310b4fb-5d8c-48bf-8629-7f611031dab6	10a2e485-265d-4b13-9ca0-ced1f38f8ed9	sections.1.data.images.bottom-right.desktop	0
87a5578b-28b9-4b39-abad-84a7931af3bb	a310b4fb-5d8c-48bf-8629-7f611031dab6	10a2e485-265d-4b13-9ca0-ced1f38f8ed9	sections.1.data.images.bottom-right.mobile	0
f1911e4c-140c-4c4f-b6e5-f9f8757be189	a310b4fb-5d8c-48bf-8629-7f611031dab6	01f9c6a6-1f93-4211-8050-5ba8f8f65b68	sections.3.data.image.desktop	0
02ce2315-afe5-435b-a6ab-8a7d843cb88c	a310b4fb-5d8c-48bf-8629-7f611031dab6	01f9c6a6-1f93-4211-8050-5ba8f8f65b68	sections.3.data.image.mobile	0
78c3e32c-32d6-44f2-ab65-77c53b69048a	a310b4fb-5d8c-48bf-8629-7f611031dab6	cc8529ff-3079-4e37-8bb1-bb113e794871	sections.4.data.image.desktop	0
d7b51324-3bc8-4b4a-ab1b-e668fd85bccc	a310b4fb-5d8c-48bf-8629-7f611031dab6	cc8529ff-3079-4e37-8bb1-bb113e794871	sections.4.data.image.mobile	0
922bb7f9-6ffe-4b79-b35e-3dac11380080	a310b4fb-5d8c-48bf-8629-7f611031dab6	1222f2f3-9325-432c-8b75-47fbd302e177	sections.6.data.images.main.desktop	0
1dfe9390-4c04-4cfe-ae71-cf94e6074f78	a310b4fb-5d8c-48bf-8629-7f611031dab6	1222f2f3-9325-432c-8b75-47fbd302e177	sections.6.data.images.main.mobile	0
53bc53b4-d0be-4fe1-9c52-6b90907601e3	a310b4fb-5d8c-48bf-8629-7f611031dab6	e9060238-17a2-480d-adfc-f913e8bb3c40	sections.6.data.images.secondaryTop.desktop	0
00f5fed3-ec1d-4f07-81b3-cb62baf79e56	a310b4fb-5d8c-48bf-8629-7f611031dab6	e9060238-17a2-480d-adfc-f913e8bb3c40	sections.6.data.images.secondaryTop.mobile	0
0a98e4a9-5c61-46b9-bb65-9765ee33b1c5	a310b4fb-5d8c-48bf-8629-7f611031dab6	6e931b1a-6128-4163-ae21-bb60d0f367b5	sections.6.data.images.secondaryBottom.desktop	0
55a535a3-b7b5-43ab-8dbe-54b403caf3a1	a310b4fb-5d8c-48bf-8629-7f611031dab6	6e931b1a-6128-4163-ae21-bb60d0f367b5	sections.6.data.images.secondaryBottom.mobile	0
987dca36-50f3-44a2-926d-8893441acbb3	a310b4fb-5d8c-48bf-8629-7f611031dab6	2ac81009-09b4-4c15-93c2-639958e45de3	sections.6.data.images.panorama.desktop	0
0c094475-188a-4e0d-9386-3570e63e558e	a310b4fb-5d8c-48bf-8629-7f611031dab6	2ac81009-09b4-4c15-93c2-639958e45de3	sections.6.data.images.panorama.mobile	0
af1991a9-e359-46a3-8567-552f31fab932	a310b4fb-5d8c-48bf-8629-7f611031dab6	b6b73492-0d5c-4a58-b47b-20ad564744fd	sections.6.data.images.inset	0
9e7e6133-a8d9-4e01-b0c5-31713cc89647	a310b4fb-5d8c-48bf-8629-7f611031dab6	af99e4a7-0e13-4454-a233-2315f8e3c9ee	sections.8.data.background.desktop	0
09552730-5c6f-4bd3-bdd9-5778f430310b	a310b4fb-5d8c-48bf-8629-7f611031dab6	af99e4a7-0e13-4454-a233-2315f8e3c9ee	sections.8.data.background.mobile	0
ece4258d-c85e-4f58-8702-8a082094152a	38a6ad92-06fe-4c90-8f4b-db375938efb0	219bd9ed-93c7-4a68-a8ab-7dc80a426bd1	sections.0.data.video	0
5b61def9-a11a-42c0-a4aa-61096fdfe3d5	38a6ad92-06fe-4c90-8f4b-db375938efb0	2bdfaa31-3167-4428-8233-074fc5ace353	sections.1.data.images.top-center.desktop	0
c8fa8c9d-bfad-4519-aeec-f39b5ae83033	38a6ad92-06fe-4c90-8f4b-db375938efb0	2bdfaa31-3167-4428-8233-074fc5ace353	sections.1.data.images.top-center.mobile	0
0fcc0fc9-bcc0-4828-9a18-b8065ddf5b3d	38a6ad92-06fe-4c90-8f4b-db375938efb0	3407c002-1820-48e0-916b-74aa769c1bf0	sections.1.data.images.left-top.desktop	0
45026167-32ea-463b-8907-e1a5893a4c1b	38a6ad92-06fe-4c90-8f4b-db375938efb0	3407c002-1820-48e0-916b-74aa769c1bf0	sections.1.data.images.left-top.mobile	0
69309fea-8fe1-46c7-a570-3773323f0110	38a6ad92-06fe-4c90-8f4b-db375938efb0	48c3823b-e922-46f0-bb27-82d305d5a43a	sections.1.data.images.left-bottom.desktop	0
21aa4ed0-76aa-4166-8b8f-435f607bdefc	38a6ad92-06fe-4c90-8f4b-db375938efb0	48c3823b-e922-46f0-bb27-82d305d5a43a	sections.1.data.images.left-bottom.mobile	0
0d4a2d0c-be9b-4dbc-a517-c4931de57de3	38a6ad92-06fe-4c90-8f4b-db375938efb0	3c595c5b-d062-484b-9a08-2d6afcbddead	sections.1.data.images.right-top.desktop	0
9459296d-a756-4acc-83bb-fadf1f7549f5	38a6ad92-06fe-4c90-8f4b-db375938efb0	3c595c5b-d062-484b-9a08-2d6afcbddead	sections.1.data.images.right-top.mobile	0
9ac1005f-6a19-4448-bdea-4ea12c6f28e7	38a6ad92-06fe-4c90-8f4b-db375938efb0	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	sections.1.data.images.right-middle.desktop	0
68985daa-b5a0-45ae-acd3-29617e22ef7d	38a6ad92-06fe-4c90-8f4b-db375938efb0	bc7e9e6d-456a-4d3e-8ccb-d9459ffe5bf5	sections.1.data.images.right-middle.mobile	0
6ce272e7-104d-45c6-a25f-4b93e3dc1566	38a6ad92-06fe-4c90-8f4b-db375938efb0	10a2e485-265d-4b13-9ca0-ced1f38f8ed9	sections.1.data.images.bottom-right.desktop	0
a85cc15a-fd0f-47a0-beed-e078849a80ed	38a6ad92-06fe-4c90-8f4b-db375938efb0	10a2e485-265d-4b13-9ca0-ced1f38f8ed9	sections.1.data.images.bottom-right.mobile	0
7fa86db6-c5a7-44bc-a60f-4174dd1a4b08	38a6ad92-06fe-4c90-8f4b-db375938efb0	01f9c6a6-1f93-4211-8050-5ba8f8f65b68	sections.3.data.image.desktop	0
05a39653-c56f-43e8-af05-80453811f944	38a6ad92-06fe-4c90-8f4b-db375938efb0	01f9c6a6-1f93-4211-8050-5ba8f8f65b68	sections.3.data.image.mobile	0
a9752aa5-bf52-4a1a-87b6-32f12b170023	38a6ad92-06fe-4c90-8f4b-db375938efb0	cc8529ff-3079-4e37-8bb1-bb113e794871	sections.4.data.image.desktop	0
00246238-30a8-40ce-9864-8708cfddd2bd	38a6ad92-06fe-4c90-8f4b-db375938efb0	cc8529ff-3079-4e37-8bb1-bb113e794871	sections.4.data.image.mobile	0
c9a5da8a-e8d2-4e57-9d0e-aa22c9b530b8	38a6ad92-06fe-4c90-8f4b-db375938efb0	1222f2f3-9325-432c-8b75-47fbd302e177	sections.6.data.images.main.desktop	0
6f47f064-cb58-4cee-81e2-031a2957dfa6	38a6ad92-06fe-4c90-8f4b-db375938efb0	1222f2f3-9325-432c-8b75-47fbd302e177	sections.6.data.images.main.mobile	0
ecfa1361-b3af-48e1-92b6-396951c6c8ae	38a6ad92-06fe-4c90-8f4b-db375938efb0	e9060238-17a2-480d-adfc-f913e8bb3c40	sections.6.data.images.secondaryTop.desktop	0
adeb37bf-45dd-46f0-aad6-cfb669548e52	38a6ad92-06fe-4c90-8f4b-db375938efb0	e9060238-17a2-480d-adfc-f913e8bb3c40	sections.6.data.images.secondaryTop.mobile	0
11e67257-761d-43fb-8f60-f2ba40d24089	38a6ad92-06fe-4c90-8f4b-db375938efb0	6e931b1a-6128-4163-ae21-bb60d0f367b5	sections.6.data.images.secondaryBottom.desktop	0
cfba769f-45da-44e0-86f2-51dbf40086e4	38a6ad92-06fe-4c90-8f4b-db375938efb0	6e931b1a-6128-4163-ae21-bb60d0f367b5	sections.6.data.images.secondaryBottom.mobile	0
729c60e9-d72c-473b-a85a-531c1a072975	38a6ad92-06fe-4c90-8f4b-db375938efb0	2ac81009-09b4-4c15-93c2-639958e45de3	sections.6.data.images.panorama.desktop	0
46f10608-58fc-4b03-9e06-4fbf9b2b7147	38a6ad92-06fe-4c90-8f4b-db375938efb0	2ac81009-09b4-4c15-93c2-639958e45de3	sections.6.data.images.panorama.mobile	0
9fa5b8aa-167e-4fd1-958b-348ea1e1b094	38a6ad92-06fe-4c90-8f4b-db375938efb0	b6b73492-0d5c-4a58-b47b-20ad564744fd	sections.6.data.images.inset	0
28c0839f-8610-4708-a564-ebd0c4978574	38a6ad92-06fe-4c90-8f4b-db375938efb0	af99e4a7-0e13-4454-a233-2315f8e3c9ee	sections.8.data.background.desktop	0
682b437b-dd96-4ea7-9e3e-2d011a6764cc	38a6ad92-06fe-4c90-8f4b-db375938efb0	af99e4a7-0e13-4454-a233-2315f8e3c9ee	sections.8.data.background.mobile	0
\.


--
-- Data for Name: RevisionReference; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."RevisionReference" (id, "sourceRevisionId", "targetRevisionId", "fieldPath", "position") FROM stdin;
477ae30b-99ca-4088-9404-f8aab7bec61b	c2c6b39e-5a99-4933-bded-b6adb22d2a45	6d528da4-cf40-455a-ab82-a8fb241cb889	productRefs.0	0
36accd2c-c6eb-4615-a16f-5019b8622aa4	c2c6b39e-5a99-4933-bded-b6adb22d2a45	1105420c-f446-4015-8e0d-1d16d9f3055f	productRefs.1	1
5cdc7e35-9d41-47da-a0b9-44b6321d63e8	c2c6b39e-5a99-4933-bded-b6adb22d2a45	f635ddfd-2c35-44bc-bc41-5fb2edad3874	productRefs.2	2
b27352fd-9a10-4581-83c2-eb7bee6096f4	c2c6b39e-5a99-4933-bded-b6adb22d2a45	6dd0329b-6542-4d96-926b-bc6b895039df	productRefs.3	3
aaf94f50-5b4a-489b-9a7e-93505524ac11	c2c6b39e-5a99-4933-bded-b6adb22d2a45	9e719947-263e-42f2-8cc8-96706020ee88	productRefs.4	4
e7ec94e6-dac8-482d-83b5-08bfdd045623	c2c6b39e-5a99-4933-bded-b6adb22d2a45	bf89be48-08c2-4328-87b0-25e4865e2238	productRefs.5	5
e3061385-158a-4309-a5c6-f416d2e89e60	c2c6b39e-5a99-4933-bded-b6adb22d2a45	51db568c-eb44-4b5c-85d0-5092b2d952a3	productRefs.6	6
9fa77395-94d7-4db4-9752-5bda15b88ff5	c2c6b39e-5a99-4933-bded-b6adb22d2a45	e173e956-da20-4267-91d0-4f2d4b03e961	productRefs.7	7
2c4057f6-9406-4c5a-a45f-e3ed8be3d624	a310b4fb-5d8c-48bf-8629-7f611031dab6	3905820b-7dfb-4efd-b48f-861a1c981ca6	sections.2.data.productRefs.0	0
f235a186-72b4-43db-9c5c-0aa8d1a29e39	a310b4fb-5d8c-48bf-8629-7f611031dab6	dc35edbc-ceb7-4607-9c08-680761af42a1	sections.2.data.productRefs.1	1
b1076a82-ae18-4f33-9fd6-ab9f64382bcc	a310b4fb-5d8c-48bf-8629-7f611031dab6	c371f1b5-ff48-4023-8537-a1362fd29189	sections.2.data.productRefs.2	2
c57bd849-96ac-475e-ad47-c9d27ce1b9c1	a310b4fb-5d8c-48bf-8629-7f611031dab6	064ca60d-d324-4a55-8b07-56b569653edd	sections.2.data.productRefs.3	3
5f0df423-a1a6-47e9-a4e9-fdbdeea0b987	a310b4fb-5d8c-48bf-8629-7f611031dab6	c371f1b5-ff48-4023-8537-a1362fd29189	sections.3.data.productRef	0
d6ccc17e-148e-44e4-8932-0feecb8621ef	a310b4fb-5d8c-48bf-8629-7f611031dab6	518f1ed0-8029-4ab4-83b4-d60510514a71	sections.4.data.productRefs.0	0
74d40c01-80e0-43dc-afe7-f7ef0d22931e	a310b4fb-5d8c-48bf-8629-7f611031dab6	73a93ee4-65dc-4b44-885b-0dc6ac611d86	sections.4.data.productRefs.1	1
390e5ec5-f881-4411-9005-c95de9ce2aa9	a310b4fb-5d8c-48bf-8629-7f611031dab6	c2c6b39e-5a99-4933-bded-b6adb22d2a45	sections.5.data.lookbookRef	0
1400e19f-0448-480b-b2b3-9dcb2e8d15e1	a310b4fb-5d8c-48bf-8629-7f611031dab6	49e001b4-f9fa-4e42-91fe-62ba51521ae6	sections.7.data.featuredStoryRef	0
1758766f-6ef5-4d03-b31b-1a2c9bb15de5	a310b4fb-5d8c-48bf-8629-7f611031dab6	02e9c970-a4e1-400d-8331-3c2a1d4f7b3a	sections.7.data.storyRefs.0	0
096e0550-1c0f-48a6-b40d-df4c423be142	a310b4fb-5d8c-48bf-8629-7f611031dab6	5b8301ce-357b-46e7-87b9-7948050872f1	sections.7.data.storyRefs.1	1
302d8e96-fb44-464f-809b-e351ca30fe1f	a310b4fb-5d8c-48bf-8629-7f611031dab6	a9afdfd7-bef7-47d6-977d-567f91d0e93d	sections.7.data.storyRefs.2	2
26798ce2-f7b2-4723-beee-ff79ecb9c113	38a6ad92-06fe-4c90-8f4b-db375938efb0	3905820b-7dfb-4efd-b48f-861a1c981ca6	sections.2.data.productRefs.0	0
ba48a59b-e8dc-4052-a173-2bfd088fc9dd	38a6ad92-06fe-4c90-8f4b-db375938efb0	dc35edbc-ceb7-4607-9c08-680761af42a1	sections.2.data.productRefs.1	1
896fe9a1-0a4a-489d-a973-6186fe343fa9	38a6ad92-06fe-4c90-8f4b-db375938efb0	c371f1b5-ff48-4023-8537-a1362fd29189	sections.2.data.productRefs.2	2
7f7eb016-7cc2-4984-8a8c-bd12c038a3db	38a6ad92-06fe-4c90-8f4b-db375938efb0	064ca60d-d324-4a55-8b07-56b569653edd	sections.2.data.productRefs.3	3
db89e5ea-e250-4faa-a629-9fab11b5c2e4	38a6ad92-06fe-4c90-8f4b-db375938efb0	c371f1b5-ff48-4023-8537-a1362fd29189	sections.3.data.productRef	0
4a3844dd-7414-4130-a837-c3931ca277a0	38a6ad92-06fe-4c90-8f4b-db375938efb0	518f1ed0-8029-4ab4-83b4-d60510514a71	sections.4.data.productRefs.0	0
e65ae84a-eba7-4919-a74a-fb1849911cb3	38a6ad92-06fe-4c90-8f4b-db375938efb0	73a93ee4-65dc-4b44-885b-0dc6ac611d86	sections.4.data.productRefs.1	1
591b8eae-70cd-4a62-bab1-256ec4b8cd5b	38a6ad92-06fe-4c90-8f4b-db375938efb0	c2c6b39e-5a99-4933-bded-b6adb22d2a45	sections.5.data.lookbookRef	0
f7c645c1-9478-4bb5-afa3-95516fbc0644	38a6ad92-06fe-4c90-8f4b-db375938efb0	49e001b4-f9fa-4e42-91fe-62ba51521ae6	sections.7.data.featuredStoryRef	0
15fdd65f-652a-4e0c-bdf2-9cf421a58574	38a6ad92-06fe-4c90-8f4b-db375938efb0	02e9c970-a4e1-400d-8331-3c2a1d4f7b3a	sections.7.data.storyRefs.0	0
703f485a-aecc-438e-99ce-0eae373af042	38a6ad92-06fe-4c90-8f4b-db375938efb0	5b8301ce-357b-46e7-87b9-7948050872f1	sections.7.data.storyRefs.1	1
8c316d5a-9ca3-4ed8-a890-1e8db175bc42	38a6ad92-06fe-4c90-8f4b-db375938efb0	a9afdfd7-bef7-47d6-977d-567f91d0e93d	sections.7.data.storyRefs.2	2
\.


--
-- Data for Name: Session; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Session" (id, "expiresAt", token, "createdAt", "updatedAt", "ipAddress", "userAgent", "userId") FROM stdin;
bJzQiJ4oKDxEDE6deeiwfoMbHM4s1JKX	2026-12-05 07:47:30.656	9qCAa3UBASoP5W30cpaTGrbbCtezt36p	2026-12-04 07:47:30.658	2026-12-04 07:47:30.658	0000:0000:0000:0000:0000:0000:0000:0000	Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36	fd680266-5f29-405e-8757-46510def5437
\.


--
-- Data for Name: Site; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Site" (id, version, "publishedReleaseId") FROM stdin;
arusa	0	\N
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."User" (id, name, email, "emailVerified", image, "createdAt", "updatedAt") FROM stdin;
fd680266-5f29-405e-8757-46510def5437	Arusa Admin	admin@arusa.local	t	\N	2026-12-04 06:48:29.805	2026-12-04 06:53:29.485
\.


--
-- Data for Name: Verification; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public."Verification" (id, identifier, value, "expiresAt", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
51ab7b35-9e22-4f66-9054-afec55d21568	b433395baeb548f6e3d4269bf54a25af7b932afa09741fba59ce93e5ad2b4adf	2026-12-04 13:48:28.145717+07	20261204060000_admin_auth	\N	\N	2026-12-04 13:48:28.086055+07	1
fb7bbe12-e943-4143-b5db-58d3fca1825f	1fb6aeec272e46b1ead80f6a6d637d3f12d9699dcd38ea8851a1a1a9085060bb	2026-12-04 13:58:51.177309+07	20261204070000_cms_foundation	\N	\N	2026-12-04 13:58:50.938827+07	1
240504ac-fbed-4675-b0d0-9525fdc14bb0	9622bfb144d02cea53d90b2ee5eaa45bb65f9e71d2be4f239552e18658ca4b30	2026-12-04 13:59:47.393688+07	20261204071000_cms_seal_integrity	\N	\N	2026-12-04 13:59:47.36996+07	1
05f9aad9-e0f1-47c4-92c9-7221b5b999ed	8c6c603938c451f70eabee773e06a4f88887d35c004cf06df7052e19ec753056	2026-12-04 14:10:03.771508+07	20261204080000_media_labels	\N	\N	2026-12-04 14:10:03.757968+07	1
ef018fd9-c2da-4ae8-9fa4-3d1b3fb79c6f	9c20771aff126bd5b3812402a29d297c3524ff5bc2de8a105cb3b97e342028d1	2026-12-04 14:14:11.543117+07	20261204081000_public_media_scope	\N	\N	2026-12-04 14:14:11.525083+07	1
\.


--
-- Name: Account Account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_pkey" PRIMARY KEY (id);


--
-- Name: AdminMembership AdminMembership_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AdminMembership"
    ADD CONSTRAINT "AdminMembership_pkey" PRIMARY KEY (id);


--
-- Name: AuditEvent AuditEvent_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditEvent"
    ADD CONSTRAINT "AuditEvent_pkey" PRIMARY KEY (id);


--
-- Name: ContentDocument ContentDocument_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentDocument"
    ADD CONSTRAINT "ContentDocument_pkey" PRIMARY KEY (id);


--
-- Name: ContentRelease ContentRelease_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRelease"
    ADD CONSTRAINT "ContentRelease_pkey" PRIMARY KEY (id);


--
-- Name: ContentRevision ContentRevision_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRevision"
    ADD CONSTRAINT "ContentRevision_pkey" PRIMARY KEY (id);


--
-- Name: MediaAsset MediaAsset_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MediaAsset"
    ADD CONSTRAINT "MediaAsset_pkey" PRIMARY KEY (id);


--
-- Name: RateLimit RateLimit_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RateLimit"
    ADD CONSTRAINT "RateLimit_pkey" PRIMARY KEY (id);


--
-- Name: ReleaseRevision ReleaseRevision_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReleaseRevision"
    ADD CONSTRAINT "ReleaseRevision_pkey" PRIMARY KEY (id);


--
-- Name: RevisionMediaUsage RevisionMediaUsage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RevisionMediaUsage"
    ADD CONSTRAINT "RevisionMediaUsage_pkey" PRIMARY KEY (id);


--
-- Name: RevisionReference RevisionReference_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RevisionReference"
    ADD CONSTRAINT "RevisionReference_pkey" PRIMARY KEY (id);


--
-- Name: Session Session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_pkey" PRIMARY KEY (id);


--
-- Name: Site Site_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Site"
    ADD CONSTRAINT "Site_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: Verification Verification_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Verification"
    ADD CONSTRAINT "Verification_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Account_providerId_accountId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON public."Account" USING btree ("providerId", "accountId");


--
-- Name: Account_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Account_userId_idx" ON public."Account" USING btree ("userId");


--
-- Name: AdminMembership_bootstrapKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "AdminMembership_bootstrapKey_key" ON public."AdminMembership" USING btree ("bootstrapKey");


--
-- Name: AdminMembership_userId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "AdminMembership_userId_key" ON public."AdminMembership" USING btree ("userId");


--
-- Name: AuditEvent_actorId_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditEvent_actorId_createdAt_idx" ON public."AuditEvent" USING btree ("actorId", "createdAt");


--
-- Name: AuditEvent_documentId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditEvent_documentId_idx" ON public."AuditEvent" USING btree ("documentId");


--
-- Name: AuditEvent_mediaId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditEvent_mediaId_idx" ON public."AuditEvent" USING btree ("mediaId");


--
-- Name: AuditEvent_releaseId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "AuditEvent_releaseId_idx" ON public."AuditEvent" USING btree ("releaseId");


--
-- Name: ContentDocument_kind_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ContentDocument_kind_slug_key" ON public."ContentDocument" USING btree (kind, slug);


--
-- Name: ContentDocument_legacyKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ContentDocument_legacyKey_key" ON public."ContentDocument" USING btree ("legacyKey");


--
-- Name: ContentRelease_createdById_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ContentRelease_createdById_idx" ON public."ContentRelease" USING btree ("createdById");


--
-- Name: ContentRelease_siteId_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ContentRelease_siteId_id_key" ON public."ContentRelease" USING btree ("siteId", id);


--
-- Name: ContentRelease_siteId_version_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ContentRelease_siteId_version_key" ON public."ContentRelease" USING btree ("siteId", version);


--
-- Name: ContentRevision_createdById_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ContentRevision_createdById_idx" ON public."ContentRevision" USING btree ("createdById");


--
-- Name: ContentRevision_documentId_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ContentRevision_documentId_id_key" ON public."ContentRevision" USING btree ("documentId", id);


--
-- Name: ContentRevision_documentId_revisionNumber_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ContentRevision_documentId_revisionNumber_key" ON public."ContentRevision" USING btree ("documentId", "revisionNumber");


--
-- Name: Document_singleton_kind; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Document_singleton_kind" ON public."ContentDocument" USING btree (kind) WHERE (kind = ANY (ARRAY['SITE'::public."ContentKind", 'HOME'::public."ContentKind"]));


--
-- Name: MediaAsset_createdById_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MediaAsset_createdById_idx" ON public."MediaAsset" USING btree ("createdById");


--
-- Name: MediaAsset_legacyKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MediaAsset_legacyKey_key" ON public."MediaAsset" USING btree ("legacyKey");


--
-- Name: MediaAsset_stagingKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MediaAsset_stagingKey_key" ON public."MediaAsset" USING btree ("stagingKey");


--
-- Name: MediaAsset_status_createdAt_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "MediaAsset_status_createdAt_idx" ON public."MediaAsset" USING btree (status, "createdAt");


--
-- Name: MediaAsset_storageKey_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "MediaAsset_storageKey_key" ON public."MediaAsset" USING btree ("storageKey");


--
-- Name: RateLimit_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "RateLimit_key_key" ON public."RateLimit" USING btree (key);


--
-- Name: ReleaseRevision_documentId_revisionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "ReleaseRevision_documentId_revisionId_idx" ON public."ReleaseRevision" USING btree ("documentId", "revisionId");


--
-- Name: ReleaseRevision_releaseId_documentId_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "ReleaseRevision_releaseId_documentId_key" ON public."ReleaseRevision" USING btree ("releaseId", "documentId");


--
-- Name: RevisionMediaUsage_mediaId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "RevisionMediaUsage_mediaId_idx" ON public."RevisionMediaUsage" USING btree ("mediaId");


--
-- Name: RevisionMediaUsage_revisionId_fieldPath_position_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "RevisionMediaUsage_revisionId_fieldPath_position_key" ON public."RevisionMediaUsage" USING btree ("revisionId", "fieldPath", "position");


--
-- Name: RevisionReference_sourceRevisionId_fieldPath_position_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "RevisionReference_sourceRevisionId_fieldPath_position_key" ON public."RevisionReference" USING btree ("sourceRevisionId", "fieldPath", "position");


--
-- Name: RevisionReference_targetRevisionId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "RevisionReference_targetRevisionId_idx" ON public."RevisionReference" USING btree ("targetRevisionId");


--
-- Name: Session_token_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "Session_token_key" ON public."Session" USING btree (token);


--
-- Name: Session_userId_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Session_userId_idx" ON public."Session" USING btree ("userId");


--
-- Name: User_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX "User_email_key" ON public."User" USING btree (email);


--
-- Name: Verification_identifier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Verification_identifier_idx" ON public."Verification" USING btree (identifier);


--
-- Name: AuditEvent cms_audit_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_audit_immutable BEFORE DELETE OR UPDATE ON public."AuditEvent" FOR EACH ROW EXECUTE FUNCTION public.cms_immutable_snapshot();


--
-- Name: ContentDocument cms_draft_pointer; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_draft_pointer BEFORE INSERT OR UPDATE ON public."ContentDocument" FOR EACH ROW EXECUTE FUNCTION public.cms_guard_draft_pointer();


--
-- Name: RevisionMediaUsage cms_media_usage_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_media_usage_guard BEFORE INSERT OR DELETE OR UPDATE ON public."RevisionMediaUsage" FOR EACH ROW EXECUTE FUNCTION public.cms_guard_revision_children();


--
-- Name: MediaAsset cms_ready_media; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_ready_media BEFORE UPDATE ON public."MediaAsset" FOR EACH ROW EXECUTE FUNCTION public.cms_guard_ready_media();


--
-- Name: RevisionReference cms_reference_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_reference_guard BEFORE INSERT OR DELETE OR UPDATE ON public."RevisionReference" FOR EACH ROW EXECUTE FUNCTION public.cms_guard_revision_children();


--
-- Name: ReleaseRevision cms_release_entries_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_release_entries_guard BEFORE INSERT OR DELETE OR UPDATE ON public."ReleaseRevision" FOR EACH ROW EXECUTE FUNCTION public.cms_guard_release_children();


--
-- Name: ContentRelease cms_release_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_release_immutable BEFORE DELETE OR UPDATE ON public."ContentRelease" FOR EACH ROW EXECUTE FUNCTION public.cms_immutable_snapshot();


--
-- Name: ContentRelease cms_release_insert_open; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_release_insert_open BEFORE INSERT ON public."ContentRelease" FOR EACH ROW EXECUTE FUNCTION public.cms_require_open_snapshot_insert();


--
-- Name: ContentRelease cms_release_seal_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_release_seal_guard BEFORE UPDATE ON public."ContentRelease" FOR EACH ROW EXECUTE FUNCTION public.cms_validate_seal();


--
-- Name: ContentRelease cms_release_sealed_at_commit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER cms_release_sealed_at_commit AFTER INSERT ON public."ContentRelease" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.cms_require_sealed_at_commit();


--
-- Name: ContentRevision cms_revision_immutable; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_revision_immutable BEFORE DELETE OR UPDATE ON public."ContentRevision" FOR EACH ROW EXECUTE FUNCTION public.cms_immutable_snapshot();


--
-- Name: ContentRevision cms_revision_insert_open; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_revision_insert_open BEFORE INSERT ON public."ContentRevision" FOR EACH ROW EXECUTE FUNCTION public.cms_require_open_snapshot_insert();


--
-- Name: ContentRevision cms_revision_seal_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_revision_seal_guard BEFORE UPDATE ON public."ContentRevision" FOR EACH ROW EXECUTE FUNCTION public.cms_validate_seal();


--
-- Name: ContentRevision cms_revision_sealed_at_commit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE CONSTRAINT TRIGGER cms_revision_sealed_at_commit AFTER INSERT ON public."ContentRevision" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.cms_require_sealed_at_commit();


--
-- Name: Site cms_site_pointer; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER cms_site_pointer BEFORE INSERT OR UPDATE ON public."Site" FOR EACH ROW EXECUTE FUNCTION public.cms_guard_site_pointer();


--
-- Name: Account Account_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AdminMembership AdminMembership_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AdminMembership"
    ADD CONSTRAINT "AdminMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: AuditEvent AuditEvent_actorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditEvent"
    ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AuditEvent AuditEvent_documentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditEvent"
    ADD CONSTRAINT "AuditEvent_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES public."ContentDocument"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AuditEvent AuditEvent_mediaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditEvent"
    ADD CONSTRAINT "AuditEvent_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES public."MediaAsset"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: AuditEvent AuditEvent_releaseId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."AuditEvent"
    ADD CONSTRAINT "AuditEvent_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES public."ContentRelease"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ContentDocument ContentDocument_id_draftRevisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentDocument"
    ADD CONSTRAINT "ContentDocument_id_draftRevisionId_fkey" FOREIGN KEY (id, "draftRevisionId") REFERENCES public."ContentRevision"("documentId", id);


--
-- Name: ContentRelease ContentRelease_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRelease"
    ADD CONSTRAINT "ContentRelease_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ContentRelease ContentRelease_homeRevisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRelease"
    ADD CONSTRAINT "ContentRelease_homeRevisionId_fkey" FOREIGN KEY ("homeRevisionId") REFERENCES public."ContentRevision"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ContentRelease ContentRelease_siteId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRelease"
    ADD CONSTRAINT "ContentRelease_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES public."Site"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ContentRelease ContentRelease_siteRevisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRelease"
    ADD CONSTRAINT "ContentRelease_siteRevisionId_fkey" FOREIGN KEY ("siteRevisionId") REFERENCES public."ContentRevision"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ContentRevision ContentRevision_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRevision"
    ADD CONSTRAINT "ContentRevision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ContentRevision ContentRevision_documentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ContentRevision"
    ADD CONSTRAINT "ContentRevision_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES public."ContentDocument"(id) ON DELETE RESTRICT;


--
-- Name: MediaAsset MediaAsset_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."MediaAsset"
    ADD CONSTRAINT "MediaAsset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ReleaseRevision ReleaseRevision_documentId_revisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReleaseRevision"
    ADD CONSTRAINT "ReleaseRevision_documentId_revisionId_fkey" FOREIGN KEY ("documentId", "revisionId") REFERENCES public."ContentRevision"("documentId", id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: ReleaseRevision ReleaseRevision_releaseId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."ReleaseRevision"
    ADD CONSTRAINT "ReleaseRevision_releaseId_fkey" FOREIGN KEY ("releaseId") REFERENCES public."ContentRelease"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: RevisionMediaUsage RevisionMediaUsage_mediaId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RevisionMediaUsage"
    ADD CONSTRAINT "RevisionMediaUsage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES public."MediaAsset"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: RevisionMediaUsage RevisionMediaUsage_revisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RevisionMediaUsage"
    ADD CONSTRAINT "RevisionMediaUsage_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES public."ContentRevision"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: RevisionReference RevisionReference_sourceRevisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RevisionReference"
    ADD CONSTRAINT "RevisionReference_sourceRevisionId_fkey" FOREIGN KEY ("sourceRevisionId") REFERENCES public."ContentRevision"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: RevisionReference RevisionReference_targetRevisionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."RevisionReference"
    ADD CONSTRAINT "RevisionReference_targetRevisionId_fkey" FOREIGN KEY ("targetRevisionId") REFERENCES public."ContentRevision"(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: Session Session_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Session"
    ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Site Site_id_publishedReleaseId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Site"
    ADD CONSTRAINT "Site_id_publishedReleaseId_fkey" FOREIGN KEY (id, "publishedReleaseId") REFERENCES public."ContentRelease"("siteId", id);


--
-- PostgreSQL database dump complete
--

\unrestrict 1XMbrIRXtczalWuhPd0XPB00WdAgzr5mIhUKHjE8kjlDMYfkHJXmh7qYdifG4K9

