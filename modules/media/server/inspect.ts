import "server-only";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";
import { CmsError } from "@/shared/server/cms-error";

const run = promisify(execFile);
const inspectMedia = async (bytes: Buffer, trustedSvg = false) => {
  if (bytes.length === 0 || bytes.length > 50 * 1024 * 1024) throw new CmsError(422, "Media must be between 1 byte and 50 MiB.");
  const detected = await fileTypeFromBuffer(bytes).catch(() => undefined);
  const svg = trustedSvg && /<svg\b/.test(bytes.subarray(0, 2000).toString("utf8"));
  const mimeType = svg ? "image/svg+xml" : detected?.mime;
  const checksum = createHash("sha256").update(bytes).digest("hex");
  if (mimeType && ["image/jpeg", "image/png", "image/webp", "image/avif", ...(trustedSvg ? ["image/svg+xml"] : [])].includes(mimeType)) {
    if (bytes.length > 20 * 1024 * 1024) throw new CmsError(422, "Image exceeds 20 MiB.");
    try {
    const image = sharp(bytes, { limitInputPixels: 24000000, failOn: "error" });
    const metadata = await image.metadata();
    const dimensions = metadata.autoOrient;
    if (!dimensions.width || !dimensions.height || dimensions.width * dimensions.height > 24000000 || (metadata.pages ?? 1) > 1) throw new CmsError(422, "Use a single image up to 24 megapixels.");
    if (!svg) await image.stats();
    return { kind: "IMAGE" as const, mimeType, checksum, bytes: bytes.length, width: dimensions.width, height: dimensions.height, durationMs: null, ext: svg ? "svg" : detected!.ext, trustedSvg: svg };
    } catch (error) { if (error instanceof CmsError) throw error; throw new CmsError(422, "Image could not be decoded. Choose a valid image file."); }
  }
  if (mimeType !== "video/mp4") throw new CmsError(422, "Use JPEG, PNG, WebP, AVIF or MP4. SVG uploads are not enabled.");
  const directory = await mkdtemp(join(tmpdir(), "arusa-video-"));
  try {
    const path = join(directory, "input.mp4"); await writeFile(path, bytes, { mode: 0o600 });
    const result = await run(process.execPath, ["--max-old-space-size=256", resolve("scripts/inspect-video.mjs"), path], { timeout: 10000, maxBuffer: 8192, env: { PATH: process.env.PATH ?? "", NODE_ENV: "production" } });
    const metadata = z.strictObject({ width: z.number().positive().max(100000), height: z.number().positive().max(100000), durationMs: z.number().int().positive().max(60000) }).parse(JSON.parse(result.stdout));
    return { ...metadata, kind: "VIDEO" as const, mimeType, checksum, bytes: bytes.length, ext: "mp4", trustedSvg: false };
  } catch { throw new CmsError(422, "Video could not be verified. Use an MP4 up to 50 MiB and 60 seconds."); }
  finally { await rm(directory, { recursive: true, force: true }); }
};

export { inspectMedia };
