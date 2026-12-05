import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadEnvConfig } from "@next/env";
import { getDatabase } from "../shared/server/database";
import { readMediaBytes, mediaExists } from "../modules/media/server/storage";

loadEnvConfig(process.cwd());
const check = async () => {
  const database = getDatabase();
  const directory = await mkdtemp(join(tmpdir(), "arusa-migration-check-"));
  const originalDirectory = process.env.CMS_STORAGE_DIR;
  const originalDriver = process.env.CMS_STORAGE_DRIVER;
  try {
    const asset = await database.mediaAsset.findUniqueOrThrow({ where: { id: "3c595c5b-d062-484b-9a08-2d6afcbddead" } });
    assert.equal(asset.driver, "LOCAL"); assert.equal(asset.status, "READY");
    assert.ok(asset.storageKey && /^media\/[a-f0-9-]+\.[a-z0-9]+$/.test(asset.storageKey)); assert.ok(asset.bytes && asset.checksum);
    process.env.CMS_STORAGE_DIR = directory;
    process.env.CMS_STORAGE_DRIVER = "S3";
    const bytes = await readMediaBytes("LOCAL", asset.storageKey);
    assert.equal(bytes.length, asset.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.checksum);
    assert.equal(await mediaExists("LOCAL", asset.storageKey, asset.bytes), true);
    await mkdir(join(directory, "media"));
    const temporaryFile = join(directory, asset.storageKey);
    await writeFile(temporaryFile, "wrong-size-local-test", { flag: "wx" });
    assert.equal(await mediaExists("LOCAL", asset.storageKey, asset.bytes), false);
    await rm(temporaryFile);
    process.env.CMS_STORAGE_DRIVER = "LOCAL";
    await assert.rejects(() => readMediaBytes("LOCAL", asset.storageKey!), (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT");
    assert.equal(await mediaExists("LOCAL", asset.storageKey, asset.bytes), false);
    console.log("Migrated media verified: original URL identity, real S3 checksum, empty-disk fallback and existence check. Wrong-size local data is not masked; LOCAL-only mode does not use S3. Original files and database unchanged.");
  } finally {
    if (originalDirectory === undefined) delete process.env.CMS_STORAGE_DIR; else process.env.CMS_STORAGE_DIR = originalDirectory;
    if (originalDriver === undefined) delete process.env.CMS_STORAGE_DRIVER; else process.env.CMS_STORAGE_DRIVER = originalDriver;
    await rm(directory, { recursive: true, force: true });
    await database.$disconnect();
  }
};
check().catch((error) => { console.error(`Migration reader check failed (${error instanceof Error ? error.name : "unknown"}). Credentials withheld.`); process.exitCode = 1; });
