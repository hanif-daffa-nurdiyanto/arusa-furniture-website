import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";
import { CmsError } from "@/shared/server/cms-error";
import { parseContentPayload, type ContentKind } from "../contracts";

type RevisionLink = { documentId: string; revisionId: string; fieldPath: string; position: number; kind: ContentKind };
type MediaLink = { mediaId: string; fieldPath: string; position: number; kind: "IMAGE" | "VIDEO" };
const extractRelations = (payload: unknown) => {
  const references: RevisionLink[] = []; const media: MediaLink[] = [];
  const visit = (value: unknown, path: string[]) => {
    if (Array.isArray(value)) { value.forEach((item, index) => visit(item, [...path, String(index)])); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    const fieldPath = path.join("."); const position = /^\d+$/.test(path.at(-1) ?? "") ? Number(path.at(-1)) : 0;
    if (typeof record.documentId === "string" && typeof record.revisionId === "string") {
      const kind: ContentKind | undefined = path.some((part) => /productRefs?$/.test(part)) ? "PRODUCT" : path.some((part) => /(?:storyRefs?|featuredStoryRef)$/.test(part)) ? "STORY" : path.includes("lookbookRef") ? "LOOKBOOK" : undefined;
      if (!kind) throw new CmsError(422, "Unknown content reference.");
      references.push({ documentId: record.documentId, revisionId: record.revisionId, fieldPath, position, kind });
    }
    if (typeof record.mediaId === "string") media.push({ mediaId: record.mediaId, fieldPath, position, kind: typeof record.decorative === "boolean" ? "IMAGE" : "VIDEO" });
    Object.entries(record).forEach(([key, child]) => visit(child, [...path, key]));
  };
  visit(payload, []);
  return { references, media };
};
const validateRelations = async (tx: Prisma.TransactionClient, kind: ContentKind, input: unknown) => {
  const payload = parseContentPayload(kind, input);
  const relations = extractRelations(payload);
  for (const id of [...new Set(relations.references.map((item) => item.documentId))].sort()) await tx.$queryRaw`SELECT id FROM "ContentDocument" WHERE id=${id}::uuid FOR SHARE`;
  for (const id of [...new Set(relations.media.map((item) => item.mediaId))].sort()) await tx.$queryRaw`SELECT id FROM "MediaAsset" WHERE id=${id}::uuid FOR SHARE`;
  for (const reference of relations.references) {
    const target = await tx.contentRevision.findUnique({ where: { id: reference.revisionId }, include: { document: true } });
    if (!target?.sealedAt || target.documentId !== reference.documentId || target.document.kind !== reference.kind || target.document.archivedAt) throw new CmsError(422, `Select an active ${reference.kind.toLowerCase()} revision for ${reference.fieldPath}.`);
  }
  const assets = await tx.mediaAsset.findMany({ where: { id: { in: [...new Set(relations.media.map((item) => item.mediaId))] } } });
  for (const usage of relations.media) {
    const asset = assets.find((item) => item.id === usage.mediaId);
    if (!asset || asset.status !== "READY" || asset.archivedAt || asset.kind !== usage.kind) throw new CmsError(422, `Select ready ${usage.kind.toLowerCase()} media for ${usage.fieldPath}.`);
  }
  return { payload, ...relations };
};

export { extractRelations, validateRelations };
