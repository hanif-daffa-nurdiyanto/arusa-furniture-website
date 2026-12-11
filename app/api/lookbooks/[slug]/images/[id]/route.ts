import { getDatabase } from "@/shared/server/database";
import { readMediaBytes } from "@/modules/media/server/storage";

const GET = async (_request: Request, { params }: { params: Promise<{ slug: string; id: string }> }) => {
  const { slug, id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 160) return new Response(null, { status: 404 });
  const db = getDatabase();
  const book = await db.contentDocument.findFirst({ where: { slug, kind: "LOOKBOOK", status: "PUBLISHED", archivedAt: null }, select: { publishedRevision: { select: { mediaUsages: { select: { mediaId: true } } } } } });
  if (!book?.publishedRevision?.mediaUsages.some((usage) => usage.mediaId === id)) return new Response(null, { status: 404 });
  const asset = await db.mediaAsset.findFirst({ where: { id, kind: "IMAGE", status: "READY", archivedAt: null } });
  if (!asset?.storageKey || !asset.mimeType) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await readMediaBytes(asset.driver, asset.storageKey)), { headers: { "Content-Type": asset.mimeType, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
};

export { GET };
