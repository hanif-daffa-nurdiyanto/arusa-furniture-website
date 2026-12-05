import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { loadEnvConfig } from "@next/env";
import { getDatabase } from "../shared/server/database";
import { getObjectStorage } from "../modules/media/server/storage-config";
import { readLocalMediaBytes, readMediaBytes, putMediaBytes, storageDriver } from "../modules/media/server/storage";
import { CmsError } from "../shared/server/cms-error";

loadEnvConfig(process.cwd());
const verifyOnly = process.argv.includes("--verify-only");
const hash = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
let phase = "configuration";
let completed = 0;
const migrate = async () => {
  if (process.argv.slice(2).some((argument) => argument !== "--verify-only")) throw new Error("Unsupported migration option.");
  if (storageDriver() !== "S3") throw new Error("Select S3 before migrating.");
  getObjectStorage(); // Validate without printing credentials or bucket endpoints.
  const database = getDatabase();
  const reportPath = resolve(".data/cms", verifyOnly ? "s3-verification-report.json" : "s3-migration-report.json");
  const verified: Array<{ id: string; storageKey: string; bytes: number; checksum: string }> = [];
  let copied = 0; let reused = 0;
  const report = async (status: string) => {
    await mkdir(dirname(reportPath), { recursive: true });
    const temporary = `${reportPath}.${randomUUID()}.tmp`;
    await writeFile(temporary, JSON.stringify({ schemaVersion: 1, status, verifyOnly, checkedAt: new Date().toISOString(), copied, reused, verified }, null, 2), { mode: 0o600 });
    await rename(temporary, reportPath);
  };
  try {
    const assets = await database.mediaAsset.findMany({ where: { driver: "LOCAL", status: "READY" }, orderBy: { id: "asc" }, select: { id: true, storageKey: true, bytes: true, checksum: true, mimeType: true } });
    const assertBytes = (asset: typeof assets[number], bytes: Buffer) => {
      if (!asset.storageKey || !asset.mimeType || !asset.bytes || !asset.checksum || bytes.length !== asset.bytes || hash(bytes) !== asset.checksum) throw new Error("Media checksum or metadata mismatch; existing object preserved.");
    };
    phase = "source preflight";
    if (!verifyOnly) for (const asset of assets) {
      if (!asset.storageKey) throw new Error("Media has no storage key.");
      assertBytes(asset, await readLocalMediaBytes(asset.storageKey));
    }
    console.log(`${verifyOnly ? "Verifying" : "Migrating"} ${assets.length} legacy media objects. IDs/revisions/database rows and local files will be preserved.`);
    for (const asset of assets) {
      if (!asset.storageKey || !asset.bytes || !asset.checksum || !asset.mimeType) throw new Error("Incomplete media metadata.");
      phase = "read target";
      let target: Buffer | undefined;
      try { target = await readMediaBytes("S3", asset.storageKey); }
      catch (error) {
        if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 404) throw error;
      }
      if (target) { assertBytes(asset, target); reused++; }
      else {
        if (verifyOnly) throw new Error("An object has not been copied to S3.");
        phase = "copy";
        const source = await readLocalMediaBytes(asset.storageKey); assertBytes(asset, source);
        try { await putMediaBytes("S3", asset.storageKey, source, asset.mimeType); copied++; }
        catch (error) {
          const collision = error instanceof CmsError && error.status === 409 || (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 412;
          if (!collision) throw error;
          reused++; // Another run may have copied the same key. Verify its bytes below.
        }
        phase = "verify copied object";
        assertBytes(asset, await readMediaBytes("S3", asset.storageKey));
      }
      verified.push({ id: asset.id, storageKey: asset.storageKey, bytes: asset.bytes, checksum: asset.checksum });
      completed++;
      await report("in-progress");
      console.log(`Verified ${completed}/${assets.length} (${copied} copied, ${reused} existing).`);
    }
    phase = "final report";
    await report("complete");
    console.log(`Migration complete: ${completed} verified, ${copied} copied, ${reused} reused. Report: ${verifyOnly ? ".data/cms/s3-verification-report.json" : ".data/cms/s3-migration-report.json"}. No database changes or local-file deletion.`);
  } catch (error) { await report("incomplete"); throw error; }
  finally { await database.$disconnect(); }
};
migrate().catch((error) => {
  console.error(`Media migration stopped at ${phase} after ${completed} objects (${error instanceof Error ? error.name : "unknown"}). Credentials and storage endpoints withheld. Verified objects are safe to reuse on rerun.`);
  process.exitCode = 1;
});
