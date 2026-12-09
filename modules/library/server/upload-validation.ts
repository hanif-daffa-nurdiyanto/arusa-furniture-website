import "server-only";

import { fileTypeFromBuffer } from "file-type";
import { MAX_MEDIA_SIZE, MEDIA_MIME_TYPES } from "../constants";
import { MediaError } from "./media-error";

const readUploadForm = async (request: Request) => {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data;")) throw new MediaError("Format upload tidak valid.");
  const limit = MAX_MEDIA_SIZE + 64 * 1024;
  const declaredSize = Number(request.headers.get("content-length"));
  if (declaredSize > limit) throw new MediaError("Ukuran file maksimal 10 MB.", 413);
  if (!request.body) throw new MediaError("File belum dipilih.");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel();
        throw new MediaError("Ukuran file maksimal 10 MB.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  try {
    return await new Response(Buffer.concat(chunks), { headers: { "content-type": contentType } }).formData();
  } catch {
    throw new MediaError("Data upload tidak valid.");
  }
};

const validateUpload = async (form: FormData) => {
  const files = form.getAll("file");
  const file = files[0];
  if (files.length !== 1 || !(file instanceof File)) throw new MediaError("Pilih satu gambar untuk diupload.");
  if (file.size === 0 || file.size > MAX_MEDIA_SIZE) throw new MediaError("Ukuran file harus 1 byte sampai 10 MB.", 413);
  const body = Buffer.from(await file.arrayBuffer());
  const detected = await fileTypeFromBuffer(body).catch(() => undefined);
  if (!detected || !MEDIA_MIME_TYPES.includes(detected.mime)) {
    throw new MediaError("Gunakan gambar JPEG, PNG, WebP, atau GIF yang valid.");
  }
  const name = (file.name.split(/[\\/]/).pop() || "image").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255) || "image";
  return { body, mimeType: detected.mime, extension: detected.ext, name };
};

export { readUploadForm, validateUpload };
