import { spawnSync } from "node:child_process";
import { loadEnvConfig } from "@next/env";
import { randomUUID } from "node:crypto";
import { getDatabase } from "../shared/server/database";
import { getServerConfig } from "../shared/server/env";
import { compileContent } from "../modules/content/server/compile";
import { publicSnapshotSchema } from "../modules/content/public-contracts";
loadEnvConfig(process.cwd());
const check = async () => {
  const url = new URL(getServerConfig().DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(url.hostname) || decodeURIComponent(url.pathname) !== "/arusa-db") throw new Error("Local development database required.");
  const database = getDatabase();
  try {
    const compiled = await database.$transaction(async (tx) => {
      const site = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "SITE", slug: "site" } } });
      const home = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "HOME", slug: "home" } } });
      return compileContent(tx, site.draftRevisionId!, home.draftRevisionId!, false);
    }, { isolationLevel: "RepeatableRead", timeout: 60000 });
    const content = { ...publicSnapshotSchema.parse(compiled.snapshot), release: { id: randomUUID(), version: 1, publishedAt: new Date().toISOString() } };
    // Feed only the public projection to a normal React SSR process; no env credentials.
    const result = spawnSync(process.execPath, ["--import", "tsx", "scripts/render-home-check.tsx"], { input: JSON.stringify(content), encoding: "utf8", timeout: 30000, maxBuffer: 1024 * 1024, env: { NODE_ENV: "test", PATH: process.env.PATH } });
    if (result.status !== 0) throw new Error("Homepage SSR validation failed.");
    console.log(result.stdout.trim());
  } finally { await database.$disconnect(); }
};
check().catch((error) => { console.error(`Homepage checks failed (${error instanceof Error ? error.message : "unknown"}). Secrets withheld.`); process.exitCode = 1; });
