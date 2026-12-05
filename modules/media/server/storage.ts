import "server-only";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { CmsError } from "@/shared/server/cms-error";

const storageDriver = () => {
  const driver = process.env.CMS_STORAGE_DRIVER ?? "LOCAL";
  if (!["LOCAL", "S3"].includes(driver) || (process.env.NODE_ENV === "production" && driver === "LOCAL")) throw new CmsError(503, "Media storage is not configured.");
  return driver as "LOCAL" | "S3";
};
const localPath = (key: string) => {
  if (!/^media\/[a-f0-9-]+\.[a-z0-9]+$/.test(key)) throw new CmsError(422, "Invalid storage key.");
  return resolve(process.env.CMS_STORAGE_DIR ?? ".data/cms", key);
};
const s3 = () => {
  if (!process.env.CMS_S3_BUCKET || !process.env.CMS_S3_REGION) throw new CmsError(503, "Media storage is not configured.");
  return new S3Client({ region: process.env.CMS_S3_REGION, endpoint: process.env.CMS_S3_ENDPOINT || undefined, forcePathStyle: process.env.CMS_S3_FORCE_PATH_STYLE === "true" });
};
const putMediaBytes = async (driver: "LOCAL" | "S3", key: string, data: Buffer, mime: string) => {
  localPath(key); // Same immutable key format for both drivers.
  if (driver === "LOCAL") { const path = localPath(key); await mkdir(dirname(path), { recursive: true }); await writeFile(path, data, { flag: "wx", mode: 0o600 }); return; }
  await s3().send(new PutObjectCommand({ Bucket: process.env.CMS_S3_BUCKET, Key: key, Body: data, ContentType: mime, IfNoneMatch: "*" }));
};
const readMediaBytes = async (driver: "LOCAL" | "S3", key: string) => {
  localPath(key);
  if (driver === "LOCAL") return readFile(localPath(key));
  const result = await s3().send(new GetObjectCommand({ Bucket: process.env.CMS_S3_BUCKET, Key: key }));
  if (!result.Body) throw new CmsError(404, "Media unavailable.");
  return Buffer.from(await result.Body.transformToByteArray());
};
const mediaExists = async (driver: "LOCAL" | "S3", key: string, bytes: number) => {
  try {
    const size = driver === "LOCAL" ? (await stat(localPath(key))).size : (await s3().send(new HeadObjectCommand({ Bucket: process.env.CMS_S3_BUCKET, Key: key }))).ContentLength;
    return size === bytes;
  } catch { return false; }
};

export { storageDriver, putMediaBytes, readMediaBytes, mediaExists };
