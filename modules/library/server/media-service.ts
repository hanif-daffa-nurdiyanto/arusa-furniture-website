import { readMediaBytes } from "@/modules/media/server/storage";
import "server-only";

import { randomUUID } from "node:crypto";
import { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/lib/prisma";
import { getCmsSession } from "@/modules/auth";
import { MEDIA_PAGE_SIZE } from "../constants";
import type { MediaFilters, MediaItem } from "../types";
import { MediaError } from "./media-error";
import { getStorage, readObject, removeObject, storeObject } from "./storage";
import { validateUpload } from "./upload-validation";

type MediaRecord = Prisma.MediaGetPayload<{ include: { _count: { select: { usages: true } } } }>;

const requireMediaAdmin = async () => {
  if (!await getCmsSession()) throw new MediaError("Session berakhir. Silakan login kembali.", 401);
};

const toMediaItem = (media: MediaRecord): MediaItem => ({
  id: media.id, name: media.name, mimeType: media.mimeType, size: media.size,
  alt: media.alt, status: media.status, createdAt: media.createdAt.toISOString(), usageCount: media._count.usages,
});

const listMedia = async ({ search, page, readyOnly }: MediaFilters) => {
  await requireMediaAdmin();
  const database = getDatabase();
  const where: Prisma.MediaWhereInput = {
    ...(search && { name: { contains: search, mode: "insensitive" } }),
    ...(readyOnly && { status: "READY" }),
  };
  const [items, total] = await database.$transaction([
    database.media.findMany({
      where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * MEDIA_PAGE_SIZE,
      take: MEDIA_PAGE_SIZE, include: { _count: { select: { usages: true } } },
    }),
    database.media.count({ where }),
  ]);
  return { items: items.map(toMediaItem), total, page, pageSize: MEDIA_PAGE_SIZE };
};

const uploadMedia = async (form: FormData) => {
  await requireMediaAdmin();
  const upload = await validateUpload(form);
  getStorage();
  const database = getDatabase();
  const objectKey = `media/${randomUUID()}.${upload.extension}`;
  const media = await database.media.create({
    data: { objectKey, name: upload.name, mimeType: upload.mimeType, size: upload.body.length },
  });
  try {
    await storeObject(objectKey, upload.body, upload.mimeType);
    const saved = await database.media.update({
      where: { id: media.id }, data: { status: "READY" }, include: { _count: { select: { usages: true } } },
    });
    return toMediaItem(saved);
  } catch {
    // Retain the row if storage cleanup fails, so the object remains traceable.
    try {
      await removeObject(objectKey);
      await database.media.delete({ where: { id: media.id } });
    } catch { /* An interrupted upload can be removed from the media library later. */ }
    throw new MediaError("Upload gagal. Periksa koneksi dan konfigurasi penyimpanan.", 502);
  }
};

const updateMediaAlt = async (id: string, alt: string) => {
  await requireMediaAdmin();
  const database = getDatabase();
  const updated = await database.media.updateMany({ where: { id, status: "READY" }, data: { alt } });
  if (updated.count === 0) throw new MediaError("Media tidak ditemukan atau belum siap.", 404);
  const media = await database.media.findUniqueOrThrow({ where: { id }, include: { _count: { select: { usages: true } } } });
  return toMediaItem(media);
};

const deleteMedia = async (id: string) => {
  await requireMediaAdmin();
  const database = getDatabase();
  const media = await database.$transaction(async (transaction) => {
    const rows = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`SELECT id FROM media WHERE id = ${id} FOR UPDATE`);
    if (rows.length === 0) throw new MediaError("Media tidak ditemukan.", 404);
    const item = await transaction.media.findUniqueOrThrow({ where: { id }, include: { _count: { select: { usages: true } } } });
    const landingAsset = await transaction.mediaAsset.findUnique({ where: { id } });
    if (landingAsset) throw new MediaError("Aset ini dipertahankan untuk konten landing Arusa dan tidak dapat dihapus.", 409);
    if (item._count.usages > 0) throw new MediaError("Media masih digunakan. Lepaskan pemakaiannya terlebih dahulu.", 409);
    if (item.status === "UPLOADING" && Date.now() - item.createdAt.getTime() < 15 * 60_000) {
      throw new MediaError("Upload masih berjalan. Tunggu sebelum mencoba menghapusnya.", 409);
    }
    await transaction.media.update({ where: { id }, data: { status: "DELETING" } });
    return item;
  });
  // A storage failure leaves DELETING metadata available for a safe retry.
  await removeObject(media.objectKey);
  await database.media.deleteMany({ where: { id, status: "DELETING" } });
};

const getMediaContent = async (id: string) => {
  await requireMediaAdmin();
  const media = await getDatabase().media.findFirst({ where: { id, status: "READY" } });
  if (!media) throw new MediaError("Media tidak ditemukan.", 404);
  return streamMediaContent(media);
};

const getPublishedProductMedia = async (slug: string, id: string) => {
  const media = await getDatabase().media.findFirst({ where: {
    id, status: "READY", productImages: { some: { product: { slug, status: "PUBLISHED" } } },
  } });
  if (!media) throw new MediaError("Media tidak ditemukan.", 404);
  return streamMediaContent(media);
};

const getPublishedBlogMedia = async (slug: string, id: string) => {
  const media = await getDatabase().media.findFirst({ where: {
    id, status: "READY", blogCovers: { some: { slug, status: "PUBLISHED" } },
  } });
  if (!media) throw new MediaError("Media tidak ditemukan.", 404);
  return streamMediaContent(media);
};

const getPublishedRichTextMedia = async (id: string) => {
  const database = getDatabase();
  const media = await database.media.findFirst({ where: { id, status: "READY" }, include: { usages: true } });
  if (!media) throw new MediaError("Media tidak ditemukan.", 404);
  const [blog, product, about] = await Promise.all([
    database.blog.findFirst({ where: { id: { in: media.usages.filter((usage) => usage.ownerType === "blog").map((usage) => usage.ownerId) }, status: "PUBLISHED" }, select: { id: true } }),
    database.product.findFirst({ where: { id: { in: media.usages.filter((usage) => usage.ownerType === "product").map((usage) => usage.ownerId) }, status: "PUBLISHED" }, select: { id: true } }),
    media.usages.some((usage) => usage.ownerType === "about" && usage.ownerId === "about") ? database.aboutPage.findFirst({ where: { id: "about", status: "PUBLISHED" }, select: { id: true } }) : null,
  ]);
  if (!blog && !product && !about) throw new MediaError("Media tidak ditemukan.", 404);
  return streamMediaContent(media);
};

const streamMediaContent = async (media: { objectKey: string; mimeType: string; size: number }) => {
  const asset = await getDatabase().mediaAsset.findUnique({ where: { storageKey: media.objectKey } });
  const body = asset?.storageKey ? new Uint8Array(await readMediaBytes(asset.driver, asset.storageKey)) : await readObject(media.objectKey);
  return new Response(body, {
    headers: {
      "Content-Type": media.mimeType, "Content-Length": String(media.size),
      "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
};

// Call inside the owner's save transaction. Media row locks serialize usage changes with deletion.
const replaceMediaUsages = async (transaction: Prisma.TransactionClient, ownerType: "product" | "blog" | "about", ownerId: string, mediaIds: string[]) => {
  await requireMediaAdmin();
  const ids = [...new Set(mediaIds)].sort();
  if (ids.length > 0) {
    const media = await transaction.$queryRaw<{ id: string; status: string }[]>(Prisma.sql`
      SELECT id, status FROM media WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE
    `);
    if (media.length !== ids.length || media.some((item) => item.status !== "READY")) {
      throw new MediaError("Salah satu media tidak tersedia.", 409);
    }
  }
  await transaction.mediaUsage.deleteMany({ where: { ownerType, ownerId } });
  if (ids.length > 0) await transaction.mediaUsage.createMany({ data: ids.map((mediaId) => ({ mediaId, ownerType, ownerId })) });
};

export { getPublishedRichTextMedia, listMedia, uploadMedia, updateMediaAlt, deleteMedia, getMediaContent, replaceMediaUsages, getPublishedProductMedia, getPublishedBlogMedia };
