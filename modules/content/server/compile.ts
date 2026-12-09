import "server-only";
import type { Prisma, ContentKind } from "@/shared/generated/prisma/client";
import { parseContentPayload } from "../contracts";
import { extractRelations, validateRelations } from "./relations";
import { CmsError } from "@/shared/server/cms-error";
import { mediaExists } from "@/modules/media/server/storage";

type Snapshot = { schemaVersion: 1; site: Record<string, unknown>; home: { sections: Array<{ id: string; type: string; data: Record<string, unknown> }> }; products: Array<Record<string, unknown>>; lookbooks: Array<Record<string, unknown>>; stories: Array<Record<string, unknown>> };
const compileContent = async (tx: Prisma.TransactionClient, siteRevisionId: string, homeRevisionId: string, reviewed: boolean, published = false) => {
  type Entry = { id: string; documentId: string; kind: ContentKind; slug: string; payload: unknown };
  const aliases = new Map<string, string>();
  const entries = new Map<string, Entry>(); const documents = new Map<string, string>();
  const load = async (id: string, expected?: ContentKind) => {
    const requestedId = id;
    if (published) {
      const source = await tx.contentRevision.findUnique({ where: { id }, select: { document: { select: { publishedRevisionId: true } } } });
      if (!source?.document.publishedRevisionId) throw new CmsError(422, "Publish the selected content before using it on the landing page.");
      id = source.document.publishedRevisionId;
      aliases.set(requestedId, id);
    }
    if (entries.has(id)) { if (expected && entries.get(id)!.kind !== expected) throw new CmsError(422, "Root revision kinds do not match."); return; }
    if (entries.size >= 300) throw new CmsError(422, "Content graph is too large.");
    const revision = await tx.contentRevision.findUnique({ where: { id } });
    if (!revision) throw new CmsError(422, "Select valid site and home revisions.");
    // Sequential reads avoid concurrent queries on one pg transaction connection.
    const document = await tx.contentDocument.findUniqueOrThrow({ where: { id: revision.documentId } });
    const outgoing = await tx.revisionReference.findMany({ where: { sourceRevisionId: id } });
    const mediaUsages = await tx.revisionMediaUsage.findMany({ where: { revisionId: id } });
    const row = { ...revision, document, outgoing, mediaUsages };
    if (!row.sealedAt || row.document.archivedAt || (expected && row.document.kind !== expected)) throw new CmsError(422, "Select valid site and home revisions.");
    if (reviewed && !row.copyReviewed) throw new CmsError(422, `Review and save ${row.document.slug} before publishing.`);
    if (documents.has(row.documentId) && documents.get(row.documentId) !== id) throw new CmsError(422, `Choose one revision of ${row.document.slug} across all references.`);
    const valid = await validateRelations(tx, row.document.kind, row.payload);
    const actualRefs = row.outgoing.map((item) => `${item.fieldPath}:${item.position}:${item.targetRevisionId}`).sort();
    const expectedRefs = valid.references.map((item) => `${item.fieldPath}:${item.position}:${item.revisionId}`).sort();
    const actualMedia = row.mediaUsages.map((item) => `${item.fieldPath}:${item.position}:${item.mediaId}`).sort();
    const expectedMedia = valid.media.map((item) => `${item.fieldPath}:${item.position}:${item.mediaId}`).sort();
    if (JSON.stringify(actualRefs) !== JSON.stringify(expectedRefs) || JSON.stringify(actualMedia) !== JSON.stringify(expectedMedia)) throw new CmsError(422, "Stored references do not match the saved content.");
    documents.set(row.documentId, id); entries.set(id, { id, documentId: row.documentId, kind: row.document.kind, slug: row.document.slug, payload: valid.payload });
    for (const reference of valid.references) await load(reference.revisionId, reference.kind);
  };
  await load(siteRevisionId, "SITE"); await load(homeRevisionId, "HOME");
  const visible = new Set<string>(); const publicMediaIds = new Set<string>();
  const activePayload = (entry: Entry) => {
    const payload = parseContentPayload(entry.kind, entry.payload);
    if (entry.kind === "HOME" && "sections" in payload) return { ...payload, sections: payload.sections.filter((section) => section.enabled) };
    return payload;
  };
  const markVisible = (id: string) => {
    id = aliases.get(id) ?? id;
    if (visible.has(id)) return;
    visible.add(id); const entry = entries.get(id)!; const relations = extractRelations(activePayload(entry));
    relations.media.forEach((usage) => publicMediaIds.add(usage.mediaId));
    relations.references.forEach((reference) => markVisible(reference.revisionId));
  };
  markVisible(siteRevisionId); markVisible(homeRevisionId);
  const allMediaIds = [...new Set([...entries.values()].flatMap((entry) => extractRelations(entry.payload).media.map((usage) => usage.mediaId)))];
  const media = await tx.mediaAsset.findMany({ where: { id: { in: allMediaIds } } });
  for (const asset of media) {
    if (!asset.storageKey || !asset.bytes || !(await mediaExists(asset.driver, asset.storageKey, asset.bytes))) throw new CmsError(422, `Media file is unavailable: ${asset.label}.`);
  }
  const resolve = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(resolve);
    if (!value || typeof value !== "object") return value;
    const object = value as Record<string, unknown>;
    if (typeof object.documentId === "string" && typeof object.revisionId === "string") return object.documentId;
    if (typeof object.mediaId === "string") {
      const asset = media.find((item) => item.id === object.mediaId)!;
      const base = { src: `/api/media/${asset.id}`, width: asset.width!, height: asset.height! };
      return typeof object.decorative === "boolean" ? { ...base, alt: object.alt, decorative: object.decorative, ...(object.crop ? { crop: object.crop } : {}) } : { ...base, durationMs: asset.durationMs, ...(object.poster ? { poster: resolve(object.poster) } : {}) };
    }
    const names: Record<string, string> = { productRefs: "productIds", productRef: "productId", storyRefs: "storyIds", featuredStoryRef: "featuredStoryId", lookbookRef: "lookbookId" };
    return Object.fromEntries(Object.entries(object).filter(([key]) => key !== "schemaVersion").map(([key, child]) => [names[key] ?? key, resolve(child)]));
  };
  const collection = (kind: ContentKind) => [...entries.values()].filter((entry) => entry.kind === kind && visible.has(entry.id)).map((entry) => ({ id: entry.documentId, slug: entry.slug, ...resolve(activePayload(entry)) as Record<string, unknown> }));
  const snapshot = { schemaVersion: 1, site: resolve(activePayload(entries.get(siteRevisionId)!)), home: resolve(activePayload(entries.get(homeRevisionId)!)), products: collection("PRODUCT"), lookbooks: collection("LOOKBOOK"), stories: collection("STORY") } as Snapshot;
  const homeAnchors = new Set(snapshot.home.sections.map((section) => section.id));
  const checkActions = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(checkActions); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (record.kind === "section" && !homeAnchors.has(String(record.sectionId))) throw new CmsError(422, `Navigation target is hidden or missing: ${record.sectionId}.`);
    if (record.kind === "brand-story" && !snapshot.home.sections.some((section) => section.type === "intro")) throw new CmsError(422, "Brand story action requires an enabled intro.");
    Object.values(record).forEach(checkActions);
  };
  checkActions(snapshot);
  return { snapshot, publicMediaIds: [...publicMediaIds], entries: [...entries.values()].map((entry) => ({ documentId: entry.documentId, revisionId: entry.id })) };
};

export { compileContent };
export type { Snapshot };
