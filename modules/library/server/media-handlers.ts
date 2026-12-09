import "server-only";

import { getCmsSession } from "@/modules/auth";
import { unstable_rethrow } from "next/navigation";
import { MediaError } from "./media-error";
import { getPublishedRichTextMedia, deleteMedia, getMediaContent, listMedia, updateMediaAlt, uploadMedia } from "./media-service";
import { readUploadForm } from "./upload-validation";

const jsonResponse = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store" },
});

const withMediaRequest = async (request: Request, action: () => Promise<Response>) => {
  try {
    if (!await getCmsSession()) return jsonResponse({ error: "Session berakhir. Silakan login kembali." }, 401);
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      const allowedOrigin = new URL(process.env.BETTER_AUTH_URL!).origin;
      if (request.headers.get("x-cms-request") !== "1" || (origin && origin !== allowedOrigin)) {
        throw new MediaError("Permintaan tidak diizinkan.", 403);
      }
    }
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof MediaError) return jsonResponse({ error: error.message }, error.status);
    return jsonResponse({ error: "Media gagal diproses. Silakan coba kembali." }, 500);
  }
};

const readMediaId = (id: string) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new MediaError("Media tidak ditemukan.", 404);
  }
  return id;
};

const handleMediaList = (request: Request) => withMediaRequest(request, async () => {
  const params = new URL(request.url).searchParams;
  const page = Number(params.get("page") || "1");
  const search = (params.get("search") || "").trim();
  if (!Number.isSafeInteger(page) || page < 1 || page > 100_000 || search.length > 100) {
    throw new MediaError("Parameter pencarian tidak valid.");
  }
  return jsonResponse(await listMedia({ search, page, readyOnly: params.get("ready") === "true" }));
});

const handleMediaUpload = (request: Request) => withMediaRequest(request, async () => (
  jsonResponse(await uploadMedia(await readUploadForm(request)), 201)
));

const handleMediaUpdate = (request: Request, context: { params: Promise<{ id: string }> }) => withMediaRequest(request, async () => {
  const id = readMediaId((await context.params).id);
  // Read only a bounded JSON body; alt text needs at most 2 KB in UTF-8.
  const reader = request.body?.getReader();
  if (!reader) throw new MediaError("Isi metadata tidak valid.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        throw new MediaError("Metadata terlalu panjang.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  let data: unknown;
  try { data = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new MediaError("Metadata tidak valid."); }
  if (!data || typeof data !== "object" || !("alt" in data) || typeof data.alt !== "string" || data.alt.length > 500) {
    throw new MediaError("Alt text maksimal 500 karakter.");
  }
  return jsonResponse(await updateMediaAlt(id, data.alt.trim()));
});

const handleMediaDelete = (request: Request, context: { params: Promise<{ id: string }> }) => withMediaRequest(request, async () => {
  await deleteMedia(readMediaId((await context.params).id));
  return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
});

const handleMediaContent = (request: Request, context: { params: Promise<{ id: string }> }) => withMediaRequest(request, async () => (
  getMediaContent(readMediaId((await context.params).id))
));

const handlePublishedRichTextMedia = async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  try {
    return await getPublishedRichTextMedia(readMediaId((await context.params).id));
  } catch (error) {
    unstable_rethrow(error);
    return jsonResponse({ error: "Media tidak ditemukan." }, error instanceof MediaError ? error.status : 500);
  }
};

export { handlePublishedRichTextMedia, handleMediaList, handleMediaUpload, handleMediaUpdate, handleMediaDelete, handleMediaContent };
