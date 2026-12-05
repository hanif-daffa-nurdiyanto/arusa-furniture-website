import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getObjectStorage } from "../modules/media/server/storage-config";
import { storageDriver, putMediaBytes, readMediaBytes, mediaExists } from "../modules/media/server/storage";

loadEnvConfig(process.cwd());
let phase = "configuration";
const check = async () => {
  assert.equal(storageDriver(), "S3");
  const key = `media/${randomUUID()}.png`;
  const bytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j7wQAAAAASUVORK5CYII=", "base64");
  const { client, bucket } = getObjectStorage();
  let created = false;
  try {
    phase = "put";
    await putMediaBytes("S3", key, bytes, "image/png"); created = true;
    phase = "head";
    assert.ok(await mediaExists("S3", key, bytes.length));
    phase = "get-checksum";
    const downloaded = await readMediaBytes("S3", key);
    assert.equal(createHash("sha256").update(downloaded).digest("hex"), createHash("sha256").update(bytes).digest("hex"));
    phase = "conditional-put";
    await assert.rejects(() => putMediaBytes("S3", key, bytes, "image/png"), (error: unknown) => (error as { status?: number }).status === 409 || (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 412);
    console.log("S3 Put/Head/Get, SHA-256 roundtrip and immutable-key protection passed.");
  } finally {
    // Only delete the exact disposable object this run created with If-None-Match.
    if (created) { await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key })); console.log("Disposable S3 probe removed. No CMS document or media records changed."); }
    client.destroy();
  }
};
check().catch((error) => { console.error(`Object storage check failed at ${phase} (${error instanceof Error ? error.name : "unknown"}, HTTP ${(error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode ?? "unavailable"}). Configuration and credentials withheld.`); process.exitCode = 1; });
