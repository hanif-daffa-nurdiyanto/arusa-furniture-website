import { loadEnvConfig } from "@next/env";
import { getDatabase } from "../shared/server/database";
import type { Prisma } from "../shared/generated/prisma/client";
import { toRichDocument } from "../shared/rich-text/document";

loadEnvConfig(process.cwd());

const database = getDatabase();
const apply = process.argv.includes("--apply");
type Payload = Record<string, unknown>;
const json = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const imageId = (payload: Payload) => {
  const image = payload.image as { mediaId?: string; desktop?: { mediaId?: string } } | undefined;
  return image?.mediaId ?? image?.desktop?.mediaId;
};
const productInput = (payload: Payload, slug: string, currency: string) => {
  const price = payload.price as { kind: string; label?: string; currency?: string; amountMinor?: number };
  const digits = price.currency ? new Intl.NumberFormat("en", { style: "currency", currency: price.currency }).resolvedOptions().maximumFractionDigits ?? 0 : 0;
  const amount = (price.amountMinor ?? 0) / 10 ** digits;
  return {
    name: String(payload.name), slug, summary: "", category: "Arusa", description: json(toRichDocument(String(payload.description ?? ""))),
    price: price.kind === "money" && price.currency === currency && Number.isSafeInteger(amount) ? amount : null,
    priceLabel: price.kind === "display" ? price.label ?? "" : new Intl.NumberFormat("en", { style: "currency", currency: price.currency }).format((price.amountMinor ?? 0) / 10 ** digits),
    discount: 0, mediaIds: imageId(payload) ? [imageId(payload)!] : [],
  };
};
const blogInput = (payload: Payload, slug: string) => ({
  title: String(payload.title), slug, summary: String(payload.excerpt), seoTitle: "", seoDescription: "",
  content: json({ type: "doc", content: ((payload.body as string[]).length > 0 ? payload.body as string[] : [""]).map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) }),
  coverId: imageId(payload) ?? null,
});
const migrate = async () => {
  const currency = (await database.siteSettings.findUnique({ where: { id: "site" } }))?.currency ?? "IDR";
  const documents = await database.contentDocument.findMany({ where: { archivedAt: null, kind: { in: ["PRODUCT", "STORY"] } }, include: { draftRevision: true, publishedRevision: true } });
  const media = await database.mediaAsset.findMany({ where: { archivedAt: null, status: "READY", kind: "IMAGE" } });
  console.log(`${media.length} image assets; ${documents.length} product/story documents. Existing destination rows are never overwritten.`);
  if (!apply) { console.log("Read-only check complete. Run with --apply after deploying the schema migration to import missing rows."); return; }
  for (const asset of media) {
    if (!asset.storageKey || !asset.mimeType || !asset.bytes) continue;
    await database.media.upsert({ where: { id: asset.id }, update: {}, create: { id: asset.id, objectKey: asset.storageKey, name: asset.label, mimeType: asset.mimeType, size: asset.bytes, status: "READY" } });
  }
  for (const document of documents) {
    if (!document.draftRevision) continue;
    const payload = document.draftRevision.payload as Payload;
    const published = document.publishedRevision?.payload as Payload | undefined;
    const status = document.publishedRevisionId === document.draftRevisionId ? "PUBLISHED" : "DRAFT";
    await database.$transaction(async (tx) => {
      if (document.kind === "PRODUCT") {
        if (await tx.product.findUnique({ where: { id: document.id } })) return;
        const { mediaIds, ...draft } = productInput(payload, document.slug, currency);
        const live = published && productInput(published, document.slug, currency);
        await tx.product.create({ data: { id: document.id, ...draft, status, ...(live && { publishedSnapshot: json({ ...live, status: "PUBLISHED" }) }) } });
        for (const [position, mediaId] of mediaIds.entries()) await tx.productImage.create({ data: { productId: document.id, mediaId, position } });
        const ids = [...new Set([...mediaIds, ...(live?.mediaIds ?? [])])];
        if (ids.length > 0) await tx.mediaUsage.createMany({ data: ids.map((mediaId) => ({ mediaId, ownerType: "product", ownerId: document.id })) });
      } else {
        if (await tx.blog.findUnique({ where: { id: document.id } })) return;
        const draft = blogInput(payload, document.slug);
        const live = published && blogInput(published, document.slug);
        await tx.blog.create({ data: { id: document.id, ...draft, status, authorId: document.draftRevision!.createdById, ...(live && { publishedAt: document.publishedRevision!.createdAt, publishedSnapshot: json({ ...live, status: "PUBLISHED" }) }) } });
        const ids = [...new Set([draft.coverId, live?.coverId].filter((id): id is string => !!id))];
        if (ids.length > 0) await tx.mediaUsage.createMany({ data: ids.map((mediaId) => ({ mediaId, ownerType: "blog", ownerId: document.id })) });
      }
    });
  }
  console.log("Import complete. Original Arusa content, IDs, files and published landing snapshot were preserved.");
};

migrate().catch(() => {
  console.error("CMS import failed. Check the database migration and existing slug conflicts; rerunning safely skips completed imports.");
  process.exitCode = 1;
}).finally(() => database.$disconnect());
