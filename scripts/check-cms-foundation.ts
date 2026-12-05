import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import pg from "pg";
import { getServerConfig } from "../shared/server/env";
import { actionSchema, cropSchema, homePayloadSchema, imageUsageSchema, parseContentPayload, priceSchema } from "../modules/content";

loadEnvConfig(process.cwd());
let step = "configuration";

const check = async () => {
  const url = new URL(getServerConfig().DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(url.hostname) || decodeURIComponent(url.pathname) !== "/arusa-db") throw new Error("Development database required.");
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  let savepoint = 0;
  let checks = 0;
  const rejected = async (label: string, action: () => Promise<unknown>, code: string) => {
    step = label;
    const name = `check_${++savepoint}`;
    await client.query(`SAVEPOINT ${name}`);
    let actual: unknown;
    try { await action(); } catch (error) { actual = (error as { code: string }).code; }
    await client.query(`ROLLBACK TO SAVEPOINT ${name}`);
    await client.query(`RELEASE SAVEPOINT ${name}`);
    assert.equal(actual, code, label);
    checks++;
  };
  try {
    step = "payload validation";
    const mediaId = randomUUID();
    const image = { mediaId, alt: "A chair", decorative: false };
    assert.equal(cropSchema.safeParse({ x: 0.8, y: 0, width: 0.3, height: 1 }).success, false);
    assert.equal(imageUsageSchema.safeParse({ ...image, alt: "" }).success, false);
    assert.equal(imageUsageSchema.safeParse({ ...image, decorative: true }).success, false);
    assert.equal(actionSchema.safeParse({ label: "Link", target: { kind: "external", url: "javascript:alert(1)" } }).success, false);
    assert.equal(priceSchema.safeParse({ kind: "money", amountMinor: 123, currency: "ZZZ" }).success, false);
    assert.equal(priceSchema.safeParse({ kind: "display", label: "$4,990" }).success, true);
    assert.throws(() => parseContentPayload("PRODUCT", { schemaVersion: 1, name: "Chair", description: "", price: { kind: "display", label: "$4,990" }, image, role: "ADMIN" }));
    const hero = { id: "hero", type: "hero", enabled: true, data: { heading: [{ text: "Arusa", italic: false }], video: { mediaId }, cta: { label: "Explore", target: { kind: "section", sectionId: "hero" } } } };
    assert.equal(homePayloadSchema.safeParse({ schemaVersion: 1, sections: [hero] }).success, true);
    assert.equal(homePayloadSchema.safeParse({ schemaVersion: 1, sections: [hero, { ...hero, id: "hero-two" }] }).success, false);
    assert.equal(homePayloadSchema.safeParse({ schemaVersion: 1, sections: [{ ...hero, data: { ...hero.data, cta: { label: "Missing", target: { kind: "section", sectionId: "missing" } } } }] }).success, false);
    checks += 10;
    await client.query("BEGIN");
    await client.query("SET LOCAL statement_timeout = '10s'");
    const actor = (await client.query('SELECT "userId" FROM "AdminMembership" WHERE "bootstrapKey" = $1 AND active', ["primary"])).rows[0]?.userId;
    assert.ok(actor, "Primary admin required");
    const document = async (kind: string, slug: string) => {
      const id = randomUUID();
      await client.query('INSERT INTO "ContentDocument" (id, kind, slug, "updatedAt") VALUES ($1, $2::"ContentKind", $3, now())', [id, kind, slug]);
      return id;
    };
    const revision = async (documentId: string, reviewed = true) => {
      const id = randomUUID();
      await client.query('INSERT INTO "ContentRevision" (id, "documentId", "revisionNumber", payload, "copyReviewed", "createdById") VALUES ($1,$2,(SELECT COALESCE(MAX("revisionNumber"),0)+1 FROM "ContentRevision" WHERE "documentId"=$2),$3::jsonb,$4,$5)', [id, documentId, JSON.stringify({ schemaVersion: 1 }), reviewed, actor]);
      return id;
    };
    const seal = (id: string) => client.query('UPDATE "ContentRevision" SET "sealedAt" = now() WHERE id=$1', [id]);
    const usage = (revisionId: string, id: string) => client.query('INSERT INTO "RevisionMediaUsage" (id,"revisionId","mediaId","fieldPath") VALUES ($1,$2,$3,$4)', [randomUUID(), revisionId, id, "image"]);
    const siteDocument = (await client.query('SELECT id FROM "ContentDocument" WHERE kind = $1', ["SITE"])).rows[0]?.id ?? await document("SITE", "site");
    const homeDocument = (await client.query('SELECT id FROM "ContentDocument" WHERE kind = $1', ["HOME"])).rows[0]?.id ?? await document("HOME", "home");
    const productDocument = await document("PRODUCT", `check-${randomUUID()}`);
    const otherDocument = await document("PRODUCT", `check-${randomUUID()}`);
    const siteRevision = await revision(siteDocument); await seal(siteRevision);
    const productRevision = await revision(productDocument);
    await rejected("singleton uniqueness", () => document("SITE", "site"), "23505");
    await rejected("missing payload schema version", () => client.query('INSERT INTO "ContentRevision" (id,"documentId","revisionNumber",payload,"createdById") VALUES ($1,$2,2,$3::jsonb,$4)', [randomUUID(), productDocument, "{}", actor]), "23514");
    await rejected("sealed insert bypass", () => client.query('INSERT INTO "ContentRevision" (id,"documentId","revisionNumber",payload,"createdById","sealedAt") VALUES ($1,$2,2,$3::jsonb,$4,now())', [randomUUID(), productDocument, '{"schemaVersion":1}', actor]), "23514");
    await rejected("unsealed draft pointer", () => client.query('UPDATE "ContentDocument" SET "draftRevisionId"=$1,version=version+1 WHERE id=$2', [productRevision, productDocument]), "23514");
    await client.query('INSERT INTO "MediaAsset" (id,kind,driver,status,"storageKey","mimeType",bytes,checksum,width,height,"createdById","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,128,$7,100,100,$8,now())', [mediaId, "IMAGE", "LOCAL", "READY", `check/${mediaId}.png`, "image/png", "a".repeat(64), actor]);
    await usage(productRevision, mediaId); await seal(productRevision);
    await rejected("revision immutable", () => client.query('UPDATE "ContentRevision" SET payload=$1::jsonb WHERE id=$2', ['{"schemaVersion":1,"changed":true}', productRevision]), "23514");
    await rejected("late media usage", () => usage(productRevision, mediaId), "23514");
    await rejected("media bytes immutable", () => client.query('UPDATE "MediaAsset" SET checksum=$1 WHERE id=$2', ["b".repeat(64), mediaId]), "23514");
    await rejected("referenced media deletion", () => client.query('DELETE FROM "MediaAsset" WHERE id=$1', [mediaId]), "23503");
    await rejected("draft pointer ownership", () => client.query('UPDATE "ContentDocument" SET "draftRevisionId"=$1,version=version+1 WHERE id=$2', [productRevision, otherDocument]), "23514");
    await rejected("document version increment", () => client.query('UPDATE "ContentDocument" SET slug=$1 WHERE id=$2', [`changed-${randomUUID()}`, productDocument]), "23514");
    const homeRevision = await revision(homeDocument);
    await client.query('INSERT INTO "RevisionReference" (id,"sourceRevisionId","targetRevisionId","fieldPath") VALUES ($1,$2,$3,$4)', [randomUUID(), homeRevision, productRevision, "products"]);
    await seal(homeRevision);
    const release = async (includeProduct: boolean, extra?: [string, string]) => {
      const id = randomUUID();
      await client.query('INSERT INTO "ContentRelease" (id,version,"siteRevisionId","homeRevisionId",snapshot,"createdById") VALUES ($1,(SELECT COALESCE(MAX(version),0)+1 FROM "ContentRelease"),$2,$3,$4::jsonb,$5)', [id, siteRevision, homeRevision, '{"schemaVersion":1}', actor]);
      const entries: Array<[string, string]> = [[siteDocument, siteRevision], [homeDocument, homeRevision]];
      if (includeProduct) entries.push([productDocument, productRevision]);
      if (extra) entries.push(extra);
      for (const [documentId, revisionId] of entries) await client.query('INSERT INTO "ReleaseRevision" (id,"releaseId","documentId","revisionId") VALUES ($1,$2,$3,$4)', [randomUUID(), id, documentId, revisionId]);
      await client.query('UPDATE "ContentRelease" SET "sealedAt"=now() WHERE id=$1', [id]);
      return id;
    };
    await rejected("release closure", () => release(false), "23514");
    const unreviewedDocument = await document("PRODUCT", `check-${randomUUID()}`);
    const unreviewedRevision = await revision(unreviewedDocument, false); await seal(unreviewedRevision);
    await rejected("unreviewed release entry", () => release(true, [unreviewedDocument, unreviewedRevision]), "23514");
    await rejected("incomplete ready media", () => client.query('INSERT INTO "MediaAsset" (id,kind,driver,status,"createdById","updatedAt") VALUES ($1,$2,$3,$4,$5,now())', [randomUUID(), "IMAGE", "LOCAL", "READY", actor]), "23514");
    const releaseId = await release(true);
    await client.query('UPDATE "Site" SET "publishedReleaseId"=$1,version=version+1 WHERE id=$2', [releaseId, "arusa"]);
    await rejected("release immutable", () => client.query('UPDATE "ContentRelease" SET snapshot=$1::jsonb WHERE id=$2', ['{"schemaVersion":1,"changed":true}', releaseId]), "23514");
    await rejected("late release entry", () => client.query('INSERT INTO "ReleaseRevision" (id,"releaseId","documentId","revisionId") VALUES ($1,$2,$3,$4)', [randomUUID(), releaseId, productDocument, productRevision]), "23514");
    await rejected("unsealed revision commit", async () => { await revision(otherDocument); await client.query("SET CONSTRAINTS ALL IMMEDIATE"); }, "23514");
    const audit = randomUUID();
    await client.query('INSERT INTO "AuditEvent" (id,"actorId",action,summary) VALUES ($1,$2,$3,$4)', [audit, actor, "DRAFT_SAVED", "Development constraint check"]);
    await rejected("audit append-only", () => client.query('DELETE FROM "AuditEvent" WHERE id=$1', [audit]), "23514");
    await client.query("SET CONSTRAINTS ALL IMMEDIATE");
    checks++;
    await client.query("ROLLBACK");
    console.log(`CMS foundation checks passed (${checks} validation/integrity checks). Database test writes rolled back; admin credentials and sessions unchanged.`);
  } finally {
    await client.query("ROLLBACK").catch(() => {});
    await client.end();
  }
};

check().catch(() => { console.error(`CMS foundation checks failed at: ${step}. Connection details withheld.`); process.exitCode = 1; });
