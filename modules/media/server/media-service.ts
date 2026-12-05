import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDatabase } from "@/shared/server/database";
import { CmsError, requireCmsAdmin } from "@/modules/cms/server/access";
import { inspectMedia } from "./inspect";
import { storageDriver, putMediaBytes, readMediaBytes } from "./storage";

const storeMedia = async (actorId: string, bytes: Buffer, label: string, legacyKey?: string, trustedSvg = false, expectedKind?: "IMAGE" | "VIDEO") => {
  const database = getDatabase();
  if (legacyKey) {
    const existing = await database.mediaAsset.findUnique({ where: { legacyKey } });
    if (existing) {
      const { createHash } = await import("node:crypto");
      if (existing.checksum !== createHash("sha256").update(bytes).digest("hex")) throw new CmsError(409, `Source changed: ${label}. Existing media was preserved.`);
      return existing;
    }
  }
  const metadata = await inspectMedia(bytes, trustedSvg);
  if (expectedKind && metadata.kind !== expectedKind) throw new CmsError(422, expectedKind === "IMAGE" ? "Choose a valid image for this field." : "Choose an MP4 video for this field.");
  const id = randomUUID(); const driver = storageDriver(); const key = `media/${id}.${metadata.ext}`;
  const asset = await database.mediaAsset.create({ data: { id, label: label.slice(0, 160) || "Untitled media", kind: metadata.kind, driver, status: "UPLOADING", legacyKey, createdById: actorId } });
  try {
    await putMediaBytes(driver, key, bytes, metadata.mimeType);
    const { ext: _ext, ...fields } = metadata;
    void _ext;
    return await database.$transaction(async (tx) => {
      const ready = await tx.mediaAsset.update({ where: { id }, data: { ...fields, storageKey: key, status: "READY" } });
      await tx.auditEvent.create({ data: { actorId, action: "MEDIA_READY", mediaId: id, summary: "Verified media is ready." } });
      return ready;
    });
  } catch (error) {
    await database.mediaAsset.update({ where: { id: asset.id }, data: { status: "FAILED" } });
    throw error;
  }
};
const uploadMedia = async (request: Request) => {
  const admin = await requireCmsAdmin(request.headers, true);
  const expectedKind = z.enum(["IMAGE", "VIDEO"]).optional().parse(request.headers.get("x-media-kind") ?? undefined);
  const reader = request.body?.getReader(); if (!reader) throw new CmsError(400, "Choose a file.");
  const chunks: Uint8Array[] = []; let size = 0;
  try { while (true) { const item = await reader.read(); if (item.done) break; size += item.value.byteLength; if (size > 50 * 1024 * 1024) { await reader.cancel(); throw new CmsError(413, "File exceeds 50 MiB."); } chunks.push(item.value); } }
  finally { reader.releaseLock(); }
  let label = "Uploaded media";
  try { label = decodeURIComponent(request.headers.get("x-file-name") ?? label).slice(0, 160); } catch { /* A display label never controls storage paths. */ }
  const asset = await storeMedia(admin.id, Buffer.concat(chunks), label, undefined, false, expectedKind);
  return { id: asset.id, asset: { id: asset.id, label: asset.label, kind: asset.kind, mimeType: asset.mimeType, width: asset.width, height: asset.height } };
};
const serveMedia = async (request: Request, id: string) => {
  z.uuid().parse(id); const database = getDatabase();
  const asset = await database.mediaAsset.findUnique({ where: { id } });
  if (!asset || asset.status !== "READY" || !asset.storageKey || !asset.mimeType) return new Response(null, { status: 404 });
  const site = await database.site.findUnique({ where: { id: "arusa" } });
  const release = site?.publishedReleaseId ? await database.contentRelease.findUnique({ where: { id: site.publishedReleaseId }, select: { publicMediaIds: true } }) : null;
  if (!release?.publicMediaIds.includes(id)) await requireCmsAdmin(request.headers);
  const bytes = await readMediaBytes(asset.driver, asset.storageKey);
  const headers = new Headers({ "Content-Type": asset.mimeType, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" });
  const range = request.headers.get("range"); let start = 0; let end = bytes.length - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${bytes.length}` } });
    if (!match[1]) start = Math.max(0, bytes.length - Number(match[2]));
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= bytes.length) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${bytes.length}` } });
    headers.set("Content-Range", `bytes ${start}-${end}/${bytes.length}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(bytes.subarray(start, end + 1)), { status: range ? 206 : 200, headers });
};
const archiveMedia = async (headers: Headers, id: string) => {
  const admin = await requireCmsAdmin(headers, true); z.uuid().parse(id);
  return getDatabase().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "MediaAsset" WHERE id=${id}::uuid FOR UPDATE`;
    const used = await tx.revisionMediaUsage.findFirst({ where: { mediaId: id } });
    if (used) throw new CmsError(409, "Media is retained by a saved revision and cannot be archived while that revision is retained.");
    await tx.mediaAsset.update({ where: { id }, data: { archivedAt: new Date() } });
    await tx.auditEvent.create({ data: { actorId: admin.id, action: "MEDIA_ARCHIVED", mediaId: id, summary: "Archived unused media." } });
    return { archived: true };
  });
};

export { storeMedia, uploadMedia, serveMedia, archiveMedia };
