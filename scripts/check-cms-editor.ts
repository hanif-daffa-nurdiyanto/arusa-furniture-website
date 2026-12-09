import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { getServerConfig } from "../shared/server/env";
import { getDatabase } from "../shared/server/database";
import { writeDraft } from "../modules/cms/server/documents";
import { updateLandingPublication } from "../modules/cms/server/direct-publication";
import { readPublishedContent } from "../modules/content/server/published-content";
import { CmsError } from "../modules/cms/server/access";

loadEnvConfig(process.cwd());
class RollbackCheck extends Error {}
const check = async () => {
  const url = new URL(getServerConfig().DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(url.hostname) || decodeURIComponent(url.pathname) !== "/arusa-db") throw new Error("Local development database required.");
  const database = getDatabase();
  try {
    const before = await database.site.findUniqueOrThrow({ where: { id: "arusa" } });
    const releases = await database.contentRelease.count();
    try {
      await database.$transaction(async (tx) => {
        const actor = (await tx.adminMembership.findUniqueOrThrow({ where: { bootstrapKey: "primary" } })).userId;
        const site = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "SITE", slug: "site" } }, include: { draftRevision: true } });
        const home = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "HOME", slug: "home" } }, include: { draftRevision: true } });
        const media = await tx.mediaAsset.findFirstOrThrow({ where: { kind: "IMAGE", status: "READY", archivedAt: null, trustedSvg: false } });
        const product = await tx.contentDocument.create({ data: { id: randomUUID(), kind: "PRODUCT", slug: `editor-check-${randomUUID()}` } });
        const payload = { schemaVersion: 1, name: "Temporary check", description: "", image: { mediaId: media.id, alt: "Furniture", decorative: false }, price: { kind: "display", label: "$329" } };
        const first = await writeDraft(tx, actor, product.id, { expectedVersion: 0, copyReviewed: false, status: "PUBLISHED", payload });
        await assert.rejects(() => writeDraft(tx, actor, product.id, { expectedVersion: 0, copyReviewed: false, payload }), (error) => error instanceof CmsError && error.status === 409);
        await writeDraft(tx, actor, site.id, { expectedVersion: site.version, copyReviewed: false, status: "PUBLISHED", payload: { ...(site.draftRevision!.payload as object), navigation: [], footerGroups: [] } });
        const oldHome = home.draftRevision!.payload as { sections: Array<{ type: string; data: object }> };
        const hero = oldHome.sections.find((item) => item.type === "hero")!;
        await writeDraft(tx, actor, home.id, { expectedVersion: home.version, copyReviewed: false, status: "PUBLISHED", payload: { schemaVersion: 1, sections: [
          { ...hero, data: { ...hero.data, cta: { label: "Explore", target: { kind: "section", sectionId: "collection" } } } },
          { id: "collection", type: "featured-products", enabled: true, data: { title: "Collection", productRefs: [{ documentId: product.id, revisionId: first.id }], cta: { label: "Shop", target: { kind: "section", sectionId: "collection" } } } },
        ] } });
        await updateLandingPublication(tx);
        const published = await readPublishedContent(tx);
        assert.equal(published.products[0].name, "Temporary check");
        assert.ok(!JSON.stringify(published).includes("revisionId"));
        await writeDraft(tx, actor, product.id, { expectedVersion: 1, copyReviewed: false, status: "DRAFT", payload: { ...payload, name: "Updated product" } });
        assert.deepEqual(await readPublishedContent(tx), published, "Saving a draft must not change live content");
        await writeDraft(tx, actor, product.id, { expectedVersion: 2, copyReviewed: false, status: "PUBLISHED", payload: { ...payload, name: "Updated product" } });
        await updateLandingPublication(tx);
        assert.equal((await readPublishedContent(tx)).products[0].name, "Updated product", "References follow published content automatically");
        assert.equal(await tx.contentRelease.count(), releases, "Direct publishing must not create releases");
        throw new RollbackCheck();
      }, { timeout: 60000 });
    } catch (error) { if (!(error instanceof RollbackCheck)) throw error; }
    assert.deepEqual(await database.site.findUniqueOrThrow({ where: { id: "arusa" } }), before);
    console.log("CMS editor checks passed: draft isolation, direct publishing, automatic references and stale-save protection. Transaction rolled back.");
  } finally { await database.$disconnect(); }
};
check().catch(() => { console.error("CMS editor checks failed. Check local migration, imported content and storage."); process.exitCode = 1; });
