import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { getServerConfig } from "../shared/server/env";
import { getDatabase } from "../shared/server/database";
import { writeDraft } from "../modules/cms/server/documents";
import { publishWithinTransaction } from "../modules/cms/server/publishing";
import { compileContent } from "../modules/content/server/compile";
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
    const counts = { revisions: await database.contentRevision.count(), documents: await database.contentDocument.count(), releases: await database.contentRelease.count() };
    try {
      await database.$transaction(async (tx) => {
        const actor = (await tx.adminMembership.findUniqueOrThrow({ where: { bootstrapKey: "primary" } })).userId;
        const siteDoc = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "SITE", slug: "site" } }, include: { draftRevision: true } });
        const homeDoc = await tx.contentDocument.findUniqueOrThrow({ where: { kind_slug: { kind: "HOME", slug: "home" } }, include: { draftRevision: true } });
        const oldSite = siteDoc.draftRevision!.payload as Record<string, unknown>;
        const oldHome = homeDoc.draftRevision!.payload as { sections: Array<Record<string, unknown>> };
        const media = await tx.mediaAsset.findFirstOrThrow({ where: { legacyKey: "seed:media:/arusa/images/featured-native-iron-chair.png" } });
        const product = await tx.contentDocument.create({ data: { id: randomUUID(), kind: "PRODUCT", slug: `editor-check-${randomUUID()}` } });
        const productRevision = await writeDraft(tx, actor, product.id, { expectedVersion: 0, copyReviewed: true, payload: { schemaVersion: 1, name: "Temporary editor check", description: "", image: { mediaId: media.id, alt: "Blue bedding", decorative: false }, price: { kind: "display", label: "$4,990" } } });
        await assert.rejects(() => writeDraft(tx, actor, product.id, { expectedVersion: 0, copyReviewed: false, payload: {} }), (error) => error instanceof CmsError && error.status === 409);
        const siteRevision = await writeDraft(tx, actor, siteDoc.id, { expectedVersion: siteDoc.version, copyReviewed: true, payload: { ...oldSite, navigation: [], footerGroups: [] } });
        const oldHero = oldHome.sections.find((section) => section.type === "hero")!;
        const hero = { ...oldHero, data: { ...(oldHero.data as object), cta: { label: "Explore", target: { kind: "section", sectionId: "home" } } } };
        const feature = { id: "collection", type: "featured-products", enabled: true, data: { title: "Collection", productRefs: [{ documentId: product.id, revisionId: productRevision.id }], cta: { label: "Shop", target: { kind: "section", sectionId: "collection" } } } };
        const homePayload = { schemaVersion: 1, sections: [hero, feature] };
        const draftHome = await writeDraft(tx, actor, homeDoc.id, { expectedVersion: homeDoc.version, copyReviewed: false, payload: homePayload });
        const preview = await compileContent(tx, siteRevision.id, draftHome.id, false);
        assert.equal(preview.snapshot.products.length, 1);
        assert.ok(!JSON.stringify(preview.snapshot).includes("storageKey"));
        await assert.rejects(() => publishWithinTransaction(tx, actor, { siteRevisionId: siteRevision.id, homeRevisionId: draftHome.id, expectedSiteVersion: before.version }), (error) => error instanceof CmsError && error.status === 422);
        const reviewedHome = await writeDraft(tx, actor, homeDoc.id, { expectedVersion: homeDoc.version + 1, copyReviewed: true, payload: homePayload });
        const published = await publishWithinTransaction(tx, actor, { siteRevisionId: siteRevision.id, homeRevisionId: reviewedHome.id, expectedSiteVersion: before.version });
        const release = await tx.contentRelease.findUniqueOrThrow({ where: { id: published.releaseId } });
        assert.ok(release.sealedAt); assert.ok(release.publicMediaIds.includes(media.id));
        const publicContent = await readPublishedContent(tx);
        assert.equal(publicContent.release.id, published.releaseId);
        assert.equal(publicContent.products[0].id, product.id);
        assert.equal(publicContent.home.sections.length, 2);
        const publicHero = publicContent.home.sections[0];
        assert.equal(publicHero.type, "hero");
        if (publicHero.type === "hero") { assert.ok(publicHero.data.video.durationSeconds > 0); assert.ok(!("durationMs" in publicHero.data.video)); }
        assert.ok(!JSON.stringify(publicContent).includes("revisionId"));
        await assert.rejects(() => publishWithinTransaction(tx, actor, { siteRevisionId: siteRevision.id, homeRevisionId: reviewedHome.id, expectedSiteVersion: before.version }), (error) => error instanceof CmsError && error.status === 409);
        const hiddenHome = await writeDraft(tx, actor, homeDoc.id, { expectedVersion: homeDoc.version + 2, copyReviewed: true, payload: { ...homePayload, sections: [hero, { ...feature, enabled: false }] } });
        const hidden = await compileContent(tx, siteRevision.id, hiddenHome.id, true);
        const afterNewDraft = await readPublishedContent(tx);
        assert.deepEqual(afterNewDraft, publicContent);
        assert.equal(hidden.snapshot.products.length, 0); assert.ok(!hidden.publicMediaIds.includes(media.id));
        const refs = await tx.revisionReference.findMany({ where: { sourceRevisionId: hiddenHome.id } }); assert.equal(refs.length, 1);
        const archived = await tx.contentDocument.updateMany({ where: { id: product.id, version: 1 }, data: { archivedAt: new Date(), version: { increment: 1 } } }); assert.equal(archived.count, 1);
        await assert.rejects(() => compileContent(tx, siteRevision.id, hiddenHome.id, false), (error) => error instanceof CmsError && error.status === 422);
        throw new RollbackCheck();
      }, { timeout: 60000 });
    } catch (error) { if (!(error instanceof RollbackCheck)) throw error; }
    const after = await database.site.findUniqueOrThrow({ where: { id: "arusa" } });
    assert.deepEqual(after, before);
    assert.equal(await database.contentRevision.count(), counts.revisions);
    assert.equal(await database.contentDocument.count(), counts.documents);
    assert.equal(await database.contentRelease.count(), counts.releases);
    console.log("CMS editor checks passed: draft CAS, reference validation, private preview, review-gated publish, sealed snapshot, stale publish rejection and disabled media isolation. Published reader and draft isolation also passed. All test changes rolled back.");
  } finally { await database.$disconnect(); }
};
check().catch((error) => { console.error(`CMS editor checks failed (${error instanceof CmsError ? error.message : error instanceof Error ? error.name : "unknown"}). Secrets withheld.`); process.exitCode = 1; });
