import "server-only";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getObjectStorage } from "./storage-config";
import { CmsError } from "@/shared/server/cms-error";

const storageDriver = () => {
  const driver = (process.env.CMS_STORAGE_DRIVER ?? "LOCAL").trim().toUpperCase();
  if (!["LOCAL", "S3"].includes(driver) || (process.env.NODE_ENV === "production" && driver === "LOCAL")) throw new CmsError(503, "Media storage is not configured.");
  return driver as "LOCAL" | "S3";
};
const localPath = (key: string) => {
  if (!/^media\/[a-f0-9-]+\.[a-z0-9]+$/.test(key)) throw new CmsError(422, "Invalid storage key.");
  return resolve(process.env.CMS_STORAGE_LOCAL_PATH ?? process.env.CMS_STORAGE_DIR ?? ".data/cms", key);
};
const putMediaBytes = async (driver: "LOCAL" | "S3", key: string, data: Buffer, mime: string) => {
  localPath(key); // Same immutable key format for both drivers.
  if (driver === "LOCAL") { const path = localPath(key); await mkdir(dirname(path), { recursive: true }); await writeFile(path, data, { flag: "wx", mode: 0o600 }); return; }
  const { client, bucket } = getObjectStorage();
  // Some S3-compatible providers ignore If-None-Match. Refuse an existing key
  // before writing as well; CMS writers reserve a fresh UUID in the database.
  const existing = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key })).then(() => true, (error: unknown) => {
    if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404) return false;
    throw error;
  });
  if (existing) throw new CmsError(409, "Media storage key already exists.");
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: data, ContentType: mime, IfNoneMatch: "*" }));
};
const readLocalMediaBytes = (key: string) => readFile(localPath(key));
const readMediaBytes = async (driver: "LOCAL" | "S3", key: string) => {
  localPath(key);
  if (driver === "LOCAL") {
    try { return await readLocalMediaBytes(key); }
    catch (error) {
      // Verified migration copies use the same immutable key. Production clones
      // have no development disk; preserve existing IDs/release URLs via S3.
      if ((error as NodeJS.ErrnoException).code !== "ENOENT" || process.env.CMS_STORAGE_DRIVER?.trim().toUpperCase() !== "S3") throw error;
    }
  }
  const { client, bucket } = getObjectStorage();
  const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  if (!result.Body) throw new CmsError(404, "Media unavailable.");
  return Buffer.from(await result.Body.transformToByteArray());
};
const mediaExists = async (driver: "LOCAL" | "S3", key: string, bytes: number) => {
  try {
    localPath(key);
    if (driver === "LOCAL") {
      try { return (await stat(localPath(key))).size === bytes; }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT" || process.env.CMS_STORAGE_DRIVER?.trim().toUpperCase() !== "S3") throw error; }
    }
    const { client, bucket } = getObjectStorage();
    const size = (await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))).ContentLength;
    return size === bytes;
  } catch { return false; }
};

export { storageDriver, putMediaBytes, readMediaBytes, readLocalMediaBytes, mediaExists };
