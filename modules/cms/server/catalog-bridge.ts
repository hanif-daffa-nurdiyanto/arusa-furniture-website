import { discountedPrice } from "@/modules/marketplace/lib/pricing";
import "server-only";

import { createHash } from "node:crypto";
import sharp from "sharp";
import type { Prisma } from "@/shared/generated/prisma/client";
import { readObject, getStorage } from "@/modules/library/server/storage";
import { writeDraft } from "./documents";
import { updateLandingPublication } from "./direct-publication";
import { CmsError } from "@/shared/server/cms-error";

type RecordValue = Record<string, unknown>;
const richText = (value: unknown): string => {
  if (!value || typeof value !== "object") return "";
  const node = value as { text?: string; content?: unknown[] };
  return node.text ?? (node.content ?? []).map(richText).join(node.content?.some((item) => (item as { type?: string }).type === "paragraph") ? "\n" : "");
};
const ensureLandingImage = async (tx: Prisma.TransactionClient, mediaId: string, actorId: string) => {
  const existing = await tx.mediaAsset.findUnique({ where: { id: mediaId } });
  if (existing?.status === "READY" && !existing.archivedAt) return;
  if (existing) throw new CmsError(422, "Media landing tidak tersedia. Pilih gambar lain.");
  const media = await tx.media.findUniqueOrThrow({ where: { id: mediaId } });
  const bytes = Buffer.from(await new Response(await readObject(media.objectKey)).arrayBuffer());
  const metadata = await sharp(bytes, { limitInputPixels: 24000000 }).metadata();
  const dimensions = metadata.autoOrient;
  if (!dimensions.width || !dimensions.height) throw new CmsError(422, "Dimensi gambar tidak tersedia.");
  await tx.mediaAsset.create({ data: {
    id: media.id, kind: "IMAGE", driver: getStorage().driver === "s3" ? "S3" : "LOCAL", status: "READY",
    label: media.name.slice(0, 160), storageKey: media.objectKey, mimeType: media.mimeType, bytes: media.size,
    width: dimensions.width, height: dimensions.height, checksum: createHash("sha256").update(bytes).digest("hex"), createdById: actorId,
  } });
};
const syncCatalogDocument = async (tx: Prisma.TransactionClient, actorId: string, kind: "PRODUCT" | "STORY", id: string, options: { updateLanding?: boolean } = {}) => {
  // The site lock serializes publishing across all editors without a separate release step.
  await tx.$queryRaw`SELECT id FROM "Site" WHERE id='arusa' FOR UPDATE`;
  const item = kind === "PRODUCT"
    ? await tx.product.findUniqueOrThrow({ where: { id }, include: { images: { orderBy: { position: "asc" } } } })
    : await tx.blog.findUniqueOrThrow({ where: { id } });
  const document = await tx.contentDocument.findUnique({ where: { id }, include: { draftRevision: true } });
  const previous = (document?.draftRevision?.payload ?? {}) as RecordValue;
  const imageId = "images" in item ? item.images[0]?.mediaId : item.coverId;
  // An image is optional in the catalog. Only landing-bound entries require one.
  if (!imageId && !document) return;
  if (!imageId && item.status === "DRAFT") return;
  if (!imageId) throw new CmsError(422, "Konten ini dipakai landing page. Pilih gambar utama sebelum menyimpan.");
  await ensureLandingImage(tx, imageId, actorId);
  const media = await tx.media.findUniqueOrThrow({ where: { id: imageId } });
  const previousImage = previous.image as RecordValue | undefined;
  const oldDesktop = previousImage?.desktop as RecordValue | undefined;
  const existingAlt = previousImage?.mediaId === imageId ? previousImage.alt : oldDesktop?.mediaId === imageId ? oldDesktop.alt : undefined;
  const alt = media.alt || (typeof existingAlt === "string" && existingAlt.trim() ? existingAlt : "name" in item ? item.name : item.title);
  const image = { mediaId: imageId, alt, decorative: false };
  const settings = await tx.siteSettings.findUnique({ where: { id: "site" } });
  const currency = settings?.currency ?? "IDR";
  const minorDigits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 0;
  const payload = "name" in item ? {
    schemaVersion: 1, name: item.name, description: richText(item.description).slice(0, 2000),
    price: item.price !== null ? { kind: "money", amountMinor: Math.round(discountedPrice(item.price, item.discount, currency) * 10 ** minorDigits), currency } : { kind: "display", label: "On request" },
    image,
  } : {
    schemaVersion: 1, title: item.title, excerpt: item.summary || item.title,
    body: richText(item.content).split("\n").filter(Boolean).map((text) => text.slice(0, 2000)).slice(0, 100),
    image: { desktop: oldDesktop?.mediaId === imageId ? { ...oldDesktop, alt: image.alt } : image, mobile: previousImage?.mobile ?? image },
  };
  if (!document) await tx.contentDocument.create({ data: { id, kind, slug: item.slug } });
  else if (document.kind !== kind) throw new CmsError(409, "Identitas konten tidak sesuai.");
  await writeDraft(tx, actorId, id, { expectedVersion: document?.version ?? 0, payload, copyReviewed: false, status: item.status }, { slug: item.slug });
  if (item.status === "PUBLISHED" && options.updateLanding !== false) await updateLandingPublication(tx);
};
const assertCatalogDeletion = async (tx: Prisma.TransactionClient, id: string) => {
  const used = await tx.revisionReference.findFirst({ where: { targetRevision: { documentId: id }, sourceRevision: { OR: [{ draftFor: { some: { archivedAt: null } } }, { publishedFor: { some: { archivedAt: null } } }] } } });
  if (used) throw new CmsError(409, "Konten masih digunakan Home atau Lookbook. Lepaskan referensinya sebelum menghapus.");
  await tx.contentDocument.updateMany({ where: { id }, data: { archivedAt: new Date(), status: "DRAFT", version: { increment: 1 } } });
};

export { syncCatalogDocument, assertCatalogDeletion, richText };
