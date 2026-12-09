import { applyCatalogProducts } from "../modules/home/server/catalog-products";
import { starterContent } from "../modules/home/data/starter-content";
import assert from "node:assert/strict";
import { loadEnvConfig } from "@next/env";
import { getDatabase } from "../shared/server/database";
import { syncCatalogDocument } from "../modules/cms/server/catalog-bridge";
import { writeDraft } from "../modules/cms/server/documents";
import { CmsError } from "../shared/server/cms-error";
import { parseProductInput } from "../modules/products/lib/product-validation";
import { parseBlogInput } from "../modules/blog/lib/blog-validation";

loadEnvConfig(process.cwd());
const database = getDatabase();
class RollbackCheck extends Error {}
const check = async () => {
  const actor = await database.adminMembership.findUniqueOrThrow({ where: { bootstrapKey: "primary" } });
  const before = await database.contentDocument.findMany({ orderBy: { id: "asc" } });
  const revisions = await database.contentRevision.count();
  const productState = await database.product.findMany({ orderBy: { id: "asc" } });
  const storyState = await database.blog.findMany({ orderBy: { id: "asc" } });
  for (const kind of ["PRODUCT", "STORY"] as const) {
    try {
      await database.$transaction(async (tx) => {
        const item = kind === "PRODUCT"
          ? await tx.product.findFirstOrThrow({ include: { images: true }, orderBy: { id: "asc" } })
          : await tx.blog.findFirstOrThrow({ orderBy: { id: "asc" } });
        const original = await tx.contentDocument.findUniqueOrThrow({ where: { id: item.id } });
        if (kind === "PRODUCT") await tx.product.update({ where: { id: item.id }, data: { status: "DRAFT", price: 125000, discount: 10 } });
        else await tx.blog.update({ where: { id: item.id }, data: { status: "DRAFT" } });
        const landing = { ...starterContent, products: [{ ...starterContent.products[0], id: item.id, slug: item.slug }] };
        if (kind === "PRODUCT") assert.deepEqual(await applyCatalogProducts(landing, tx), landing, "Draft product covers/prices must not appear on the public landing");
        await syncCatalogDocument(tx, actor.userId, kind, item.id);
        const draft = await tx.contentDocument.findUniqueOrThrow({ where: { id: item.id } });
        assert.equal(draft.version, original.version + 1);
        assert.equal(draft.status, "DRAFT");
        assert.equal(draft.publishedRevisionId, original.publishedRevisionId, "Draft saves must preserve the published pointer");
        if ("images" in item) {
          const input = parseProductInput({ ...item, price: 125000, discount: 10, status: "PUBLISHED", mediaIds: item.images.map((image) => image.mediaId) });
          await tx.product.update({ where: { id: item.id }, data: { status: "PUBLISHED", price: 125000, discount: 10, publishedSnapshot: JSON.parse(JSON.stringify(input)) } });
        } else {
          const input = parseBlogInput({ ...item, status: "PUBLISHED" });
          await tx.blog.update({ where: { id: item.id }, data: { status: "PUBLISHED", publishedSnapshot: JSON.parse(JSON.stringify(input)) } });
        }
        await syncCatalogDocument(tx, actor.userId, kind, item.id);
        const published = await tx.contentDocument.findUniqueOrThrow({ where: { id: item.id }, include: { draftRevision: true } });
        assert.equal(published.version, draft.version + 1, "Publishing must increment the document version exactly once");
        assert.equal(published.status, "PUBLISHED");
        assert.equal(published.publishedRevisionId, published.draftRevisionId);
        assert.ok(published.draftRevision?.sealedAt);
        if ("images" in item) {
          const cover = [...item.images].sort((a, b) => a.position - b.position)[0];
          const currentLanding = await applyCatalogProducts(landing, tx);
          assert.equal(currentLanding.products[0].image.src, `/api/products/${item.slug}/images/${cover.mediaId}`, "Landing must use the product gallery cover");
          assert.equal(currentLanding.products[0].price.kind, "money", "Numeric product pricing must replace the legacy display label");
        }
        await assert.rejects(() => writeDraft(tx, actor.userId, item.id, { expectedVersion: original.version, copyReviewed: false, payload: published.draftRevision!.payload, status: "PUBLISHED" }), (error) => error instanceof CmsError && error.status === 409);
        throw new RollbackCheck();
      }, { timeout: 30000 });
    } catch (error) { if (!(error instanceof RollbackCheck)) throw error; }
    console.log(`${kind}: draft, publish and stale-save checks passed; transaction rolled back.`);
  }
  assert.deepEqual(await database.contentDocument.findMany({ orderBy: { id: "asc" } }), before);
  assert.equal(await database.contentRevision.count(), revisions);
  assert.deepEqual(await database.product.findMany({ orderBy: { id: "asc" } }), productState);
  assert.deepEqual(await database.blog.findMany({ orderBy: { id: "asc" } }), storyState);
  console.log("No content was published or changed.");
};
check().catch((error) => { console.error(error instanceof Error ? error.message : "Publication checks failed."); process.exitCode = 1; }).finally(() => database.$disconnect());
