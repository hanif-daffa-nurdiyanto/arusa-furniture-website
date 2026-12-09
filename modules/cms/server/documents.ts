import { randomUUID } from "node:crypto";
import "server-only";
import { z } from "zod";
import { getDatabase } from "@/shared/server/database";
import { storageDriver } from "@/modules/media/server/storage";
import type { Prisma } from "@/shared/generated/prisma/client";
import { createDocumentSchema } from "@/modules/content";
import { validateRelations } from "@/modules/content/server/relations";
import { CmsError, requireCmsAdmin } from "./access";

const saveSchema = z.strictObject({ status: z.enum(["DRAFT", "PUBLISHED"]).optional(), expectedVersion: z.number().int().nonnegative(), copyReviewed: z.boolean(), payload: z.unknown() });
const revisionInput = (payload: unknown) => JSON.parse(JSON.stringify(payload)) as Prisma.InputJsonValue;
const writeDraft = async (tx: Prisma.TransactionClient, actorId: string, documentId: string, input: unknown, options: { slug?: string } = {}) => {
  const data = saveSchema.parse(input);
  await tx.$queryRaw`SELECT id FROM "ContentDocument" WHERE id=${documentId}::uuid FOR UPDATE`;
  const document = await tx.contentDocument.findUnique({ where: { id: documentId } });
  if (!document || document.archivedAt) throw new CmsError(404, "Document is unavailable.");
  if (document.version !== data.expectedVersion) throw new CmsError(409, "A newer version exists. Reload before saving.");
  const valid = await validateRelations(tx, document.kind, data.payload);
  const revision = await tx.contentRevision.create({ data: { documentId, revisionNumber: data.expectedVersion + 1, payload: revisionInput(valid.payload), copyReviewed: data.copyReviewed, createdById: actorId } });
  if (valid.references.length > 0) await tx.revisionReference.createMany({ data: valid.references.map(({ revisionId, fieldPath, position }) => ({ sourceRevisionId: revision.id, targetRevisionId: revisionId, fieldPath, position })) });
  if (valid.media.length > 0) await tx.revisionMediaUsage.createMany({ data: valid.media.map(({ mediaId, fieldPath, position }) => ({ revisionId: revision.id, mediaId, fieldPath, position })) });
  await tx.contentRevision.update({ where: { id: revision.id }, data: { sealedAt: new Date() } });
  const updated = await tx.contentDocument.updateMany({ where: { id: documentId, version: data.expectedVersion, archivedAt: null }, data: {
    draftRevisionId: revision.id, version: { increment: 1 },
    ...(options.slug !== undefined && { slug: options.slug }),
    ...(data.status && { status: data.status }),
    ...(data.status === "PUBLISHED" && { publishedRevisionId: revision.id }),
  } });
  if (updated.count !== 1) throw new CmsError(409, "A newer version exists. Reload before saving.");
  await tx.auditEvent.create({ data: { actorId, action: "DRAFT_SAVED", documentId, summary: `Saved ${document.kind.toLowerCase()} revision ${revision.revisionNumber}.` } });
  return revision;
};
const listWorkspace = async (headers: Headers) => {
  await requireCmsAdmin(headers);
  const database = getDatabase();
  const [documents, media, site] = await Promise.all([
    database.contentDocument.findMany({ where: { archivedAt: null }, orderBy: [{ kind: "asc" }, { slug: "asc" }], take: 300, select: { id: true, kind: true, slug: true, status: true, publishedRevisionId: true, version: true, draftRevisionId: true, draftRevision: { select: { id: true, payload: true, copyReviewed: true, revisionNumber: true } } } }),
    database.mediaAsset.findMany({ where: { archivedAt: null, status: "READY" }, orderBy: { createdAt: "desc" }, take: 500, select: { id: true, label: true, kind: true, mimeType: true, width: true, height: true } }),
    database.site.findUniqueOrThrow({ where: { id: "arusa" }, select: { id: true, version: true, publishedReleaseId: true, publicMediaIds: true, publishedAt: true } }),
  ]);
  return { documents, media, site, storage: { driver: storageDriver() } };
};
const createDocument = async (headers: Headers, input: unknown) => {
  const admin = await requireCmsAdmin(headers, true); const data = createDocumentSchema.parse(input);
  return getDatabase().$transaction(async (tx) => {
    const document = await tx.contentDocument.create({ data: { ...data, id: randomUUID() } });
    await tx.auditEvent.create({ data: { actorId: admin.id, action: "DOCUMENT_CREATED", documentId: document.id, summary: `Created ${document.kind.toLowerCase()} document.` } });
    return { id: document.id };
  });
};
const saveDocument = async (headers: Headers, id: string, input: unknown) => {
  const admin = await requireCmsAdmin(headers, true); z.uuid().parse(id);
  const { updateLandingPublication } = await import("./direct-publication");
  return getDatabase().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Site" WHERE id='arusa' FOR UPDATE`;
    const data = saveSchema.parse(input);
    const target = await tx.contentDocument.findUniqueOrThrow({ where: { id } });
    if (target.kind === "PRODUCT") throw new CmsError(409, "Kelola harga dan cover melalui editor Produk.");
    if (target.kind === "SITE" && admin.role !== "ADMIN") throw new CmsError(403, "Akses Admin diperlukan.");
    const revision = await writeDraft(tx, admin.id, id, { ...data, status: data.status ?? "DRAFT" });
    if (data.status === "PUBLISHED") await updateLandingPublication(tx);
    return revision;
  }, { timeout: 60000 });
};

export { listWorkspace, createDocument, saveDocument, writeDraft, revisionInput };
