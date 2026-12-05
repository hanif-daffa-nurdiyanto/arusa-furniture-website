import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { getDatabase } from "../shared/server/database";
import { getServerConfig } from "../shared/server/env";
import { compileContent } from "../modules/content/server/compile";
import { publicSnapshotSchema } from "../modules/content/public-contracts";
import { readPublishedContent } from "../modules/content/server/published-content";
import { parsePageQuery, paginatePublishedItems } from "../modules/content/server/public-queries";
import { PublicContentError, publicContentResponse } from "../modules/content/server/public-content-error";

loadEnvConfig(process.cwd());
const isCode = (code: string) => (error: unknown) => error instanceof PublicContentError && error.code === code;
const check = async () => {
  const config = getServerConfig();
  const url = new URL(config.DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(url.hostname) || decodeURIComponent(url.pathname) !== "/arusa-db") throw new Error("Local development database required.");
  const database = getDatabase();
  try {
    const before = await database.site.findUniqueOrThrow({ where: { id: "arusa" } });
    // Read fixture drafts only for DTO coverage; this is never used by a public endpoint.
    const compiled = await database.$transaction(async (tx) => {
      const site = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "SITE", slug: "site" } } });
      const home = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "HOME", slug: "home" } } });
      return compileContent(tx, site.draftRevisionId!, home.draftRevisionId!, false);
    }, { isolationLevel: "RepeatableRead", timeout: 60000 });
    const source = structuredClone(compiled.snapshot);
    const secretMarker = "internal-field-must-not-escape";
    Object.assign(source, { createdById: secretMarker, draftRevisionId: secretMarker });
    Object.assign(source.site, { storageKey: secretMarker });
    source.products.forEach((item) => Object.assign(item, { createdById: secretMarker, sourcePath: secretMarker }));
    const dto = publicSnapshotSchema.parse(source);
    assert.ok(!JSON.stringify(dto).includes(secretMarker));
    assert.ok(!JSON.stringify(dto).includes("durationMs"));
    assert.equal(dto.home.sections.length, compiled.snapshot.home.sections.length);
    assert.ok(dto.products.length > 1);
    const invalid = structuredClone(source);
    Object.assign(invalid.home.sections[0], { enabled: false });
    assert.equal(publicSnapshotSchema.safeParse(invalid).success, false);
    const invalidReference = structuredClone(source);
    const feature = invalidReference.home.sections.find((section) => section.type === "featured-products");
    if (feature) { feature.data.productIds = [randomUUID()]; assert.equal(publicSnapshotSchema.safeParse(invalidReference).success, false); }
    const release = { id: randomUUID(), version: 1, publishedAt: new Date().toISOString() };
    const first = paginatePublishedItems(dto.products, release, "products", parsePageQuery(new URLSearchParams("limit=1"), "products"));
    assert.equal(first.items.length, 1); assert.ok(first.pageInfo.nextCursor);
    const secondQuery = parsePageQuery(new URLSearchParams({ limit: "1", cursor: first.pageInfo.nextCursor! }), "products");
    const second = paginatePublishedItems(dto.products, release, "products", secondQuery);
    assert.notEqual(first.items[0].id, second.items[0].id);
    assert.throws(() => paginatePublishedItems(dto.products, { ...release, id: randomUUID() }, "products", secondQuery), isCode("CONTENT_VERSION_CHANGED"));
    assert.throws(() => parsePageQuery(new URLSearchParams({ cursor: first.pageInfo.nextCursor! }), "stories"), isCode("INVALID_CONTENT_QUERY"));
    const forged = { ...secondQuery, cursor: { ...secondQuery.cursor!, id: randomUUID() } };
    assert.throws(() => paginatePublishedItems(dto.products, release, "products", forged), isCode("INVALID_CONTENT_QUERY"));
    const seen: string[] = []; let next: string | null = null;
    do {
      const params: URLSearchParams = new URLSearchParams({ limit: "3", ...(next ? { cursor: next } : {}) });
      const page = paginatePublishedItems([...dto.products].reverse(), release, "products", parsePageQuery(params, "products"));
      seen.push(...page.items.map((item) => item.id)); next = page.pageInfo.nextCursor;
    } while (next);
    assert.equal(seen.length, dto.products.length); assert.equal(new Set(seen).size, seen.length);
    const empty = paginatePublishedItems([], release, "stories", { limit: 12 });
    assert.deepEqual(empty.items, []); assert.equal(empty.pageInfo.nextCursor, null);
    for (const query of ["limit=0", "limit=-1", "limit=101", "limit=1.5", "limit=01", "limit=", "limit=1&limit=2", "cursor=", "cursor=%%%", "cursor=e30", "cursor=a&cursor=b", "filter=draft"]) assert.throws(() => parsePageQuery(new URLSearchParams(query), "products"), isCode("INVALID_CONTENT_QUERY"));
    const success = await publicContentResponse(async () => ({ ...dto, release }));
    assert.equal(success.status, 200); assert.equal(success.headers.get("cache-control"), "no-store");
    assert.equal((await success.json()).release.id, release.id);
    const unavailable = await publicContentResponse(async () => { throw new Error(secretMarker); });
    assert.equal(unavailable.status, 503); assert.equal(unavailable.headers.get("cache-control"), "no-store");
    assert.deepEqual(await unavailable.json(), { error: { code: "CONTENT_UNAVAILABLE", message: "Content is temporarily unavailable." } });
    if (!before.publishedReleaseId) await assert.rejects(() => readPublishedContent(database), isCode("CONTENT_NOT_PUBLISHED"));
    assert.deepEqual(await database.site.findUniqueOrThrow({ where: { id: "arusa" } }), before);
    console.log("Public content checks passed: DTO allowlist, video units, disabled/reference rejection, deterministic complete pagination, invalid/cross-collection/stale cursors, empty collection and safe errors. Read-only; nothing published.");
  } finally { await database.$disconnect(); }
};
check().catch((error) => { console.error(`Public content checks failed (${error instanceof Error ? error.name : "unknown"}). Secrets withheld.`); process.exitCode = 1; });
