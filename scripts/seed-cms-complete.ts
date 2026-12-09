import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { loadEnvConfig } from "@next/env";
import { Prisma } from "../shared/generated/prisma/client";
import { getDatabase } from "../shared/server/database";
import { DEFAULT_SITE } from "../shared/site/site-config";
import { parseRichText } from "../shared/rich-text/validation";
import { hasRichContent, richTextMediaIds } from "../shared/rich-text/document";
import { parseProductInput } from "../modules/products/lib/product-validation";
import { parseBlogInput } from "../modules/blog/lib/blog-validation";
import { parseContentPayload } from "../modules/content/contracts";
import { syncCatalogDocument } from "../modules/cms/server/catalog-bridge";
import { writeDraft } from "../modules/cms/server/documents";
import { updateLandingPublication } from "../modules/cms/server/direct-publication";
import { publicSnapshotSchema } from "../modules/content/public-contracts";
import { productSeeds, productDescription } from "../seed-data/arusa/products";
import { storySeeds, storyContent } from "../seed-data/arusa/stories";
import { aboutContent, contactSeed } from "../seed-data/arusa/pages";
import { document, heading, paragraph, linkParagraph } from "../seed-data/arusa/rich-text";

loadEnvConfig(process.cwd());
const database = getDatabase();
const apply = process.argv.includes("--apply");
const json = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const includeImages = { images: { orderBy: { position: "asc" as const }, include: { media: true } } };
type ProductRow = Prisma.ProductGetPayload<{ include: typeof includeImages }>;
type StoryRow = Prisma.BlogGetPayload<Record<string, never>>;

const planProduct = (item: ProductRow, currency: string) => {
  const seed = productSeeds.find((entry) => entry.slug === item.slug);
  if (item.price === null && (!seed || currency !== "IDR")) throw new Error(`Set a numeric ${currency} price for ${item.slug} before publishing; demo prices are IDR only.`);
  const previous = parseRichText(item.description);
  const description = !hasRichContent(previous) && seed ? productDescription(seed, item.name) : previous;
  const result = parseProductInput({
    name: item.name, slug: item.slug, summary: item.summary || seed?.introduction || `${item.name}, a considered addition to the Arusa collection.`,
    description, category: !item.category || item.category === "Arusa" ? seed?.category ?? "Living" : item.category,
    price: item.price ?? seed!.price, discount: item.price === null && item.discount === 0 ? seed!.discount : item.discount,
    mediaIds: item.images.map((image) => image.mediaId), status: "PUBLISHED",
  });
  if (result.mediaIds.length === 0 || item.images.some((image) => image.media.status !== "READY")) throw new Error(`A ready gallery cover is required for ${item.slug}.`);
  if (!hasRichContent(result.description)) throw new Error(`Complete the description for ${item.slug} before publishing.`);
  return result;
};
const planStory = (item: StoryRow) => {
  const seed = storySeeds.find((entry) => entry.slug === item.slug);
  const previous = parseRichText(item.content);
  const enrich = seed && (!hasRichContent(previous) || (item.version === 1 && previous.content.length === 1));
  const content = enrich ? storyContent(seed) : previous;
  return parseBlogInput({
    title: item.title, slug: item.slug, summary: item.summary || seed?.summary || item.title,
    content, coverId: item.coverId, seoTitle: item.seoTitle || `${item.title} | Arusa`.slice(0, 160),
    seoDescription: item.seoDescription || (seed?.summary ?? item.summary ?? item.title).slice(0, 320), status: "PUBLISHED",
  });
};
const productChanged = (item: ProductRow, input: ReturnType<typeof planProduct>) => item.status !== "PUBLISHED"
  || !isDeepStrictEqual(item.publishedSnapshot, json(input))
  || item.summary !== input.summary || item.category !== input.category || item.price !== input.price || item.discount !== input.discount
  || !isDeepStrictEqual(item.description, input.description);
const storyChanged = (item: StoryRow, input: ReturnType<typeof planStory>) => item.status !== "PUBLISHED"
  || !isDeepStrictEqual(item.publishedSnapshot, json(input)) || item.summary !== input.summary
  || item.seoTitle !== input.seoTitle || item.seoDescription !== input.seoDescription || !isDeepStrictEqual(item.content, input.content);

// Trusted CLI writes follow the same media row-lock protocol as CMS mutations.
const syncUsages = async (tx: Prisma.TransactionClient, ownerType: "product" | "blog" | "about", ownerId: string, mediaIds: string[]) => {
  const ids = [...new Set(mediaIds)].sort();
  if (ids.length > 0) {
    const media = await tx.$queryRaw<{ id: string; status: string }[]>(Prisma.sql`SELECT id, status FROM media WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`);
    if (media.length !== ids.length || media.some((item) => item.status !== "READY")) throw new Error("A seed media reference is unavailable.");
  }
  await tx.mediaUsage.deleteMany({ where: { ownerType, ownerId } });
  if (ids.length > 0) await tx.mediaUsage.createMany({ data: ids.map((mediaId) => ({ mediaId, ownerType, ownerId })) });
};
const genericStory = (title: string) => document(heading(title), paragraph("A story from the Arusa collection."), linkParagraph("Explore more in ", "our journal.", "/blog"));

const seed = async () => {
  const [products, stories, settings, roots, actor] = await Promise.all([
    database.product.findMany({ include: includeImages, orderBy: { slug: "asc" } }),
    database.blog.findMany({ orderBy: { slug: "asc" } }),
    database.siteSettings.findUnique({ where: { id: "site" } }),
    database.contentDocument.findMany({ where: { kind: { in: ["SITE", "HOME", "LOOKBOOK"] }, archivedAt: null }, include: { draftRevision: true } }),
    database.adminMembership.findUnique({ where: { bootstrapKey: "primary" }, include: { user: true } }),
  ]);
  if (!actor?.active || actor.role !== "ADMIN" || !actor.user.isActive) throw new Error("An active primary admin is required.");
  if (products.length === 0 || !roots.some((row) => row.kind === "HOME") || !roots.some((row) => row.kind === "SITE")) throw new Error("Run cms:seed and cms:import --apply before the complete seed.");
  const currency = settings?.currency ?? DEFAULT_SITE.currency;
  products.forEach((item) => planProduct(item, currency));
  stories.forEach((item) => parseBlogInput({ ...planStory(item), content: hasRichContent(parseRichText(item.content)) ? planStory(item).content : genericStory(item.title) }));
  roots.forEach((row) => { if (!row.draftRevision) throw new Error(`Missing draft for ${row.kind.toLowerCase()}.`); parseContentPayload(row.kind, row.draftRevision.payload); });
  parseRichText(aboutContent);
  console.log(`Complete seed: ${products.length} existing products, ${stories.length} existing stories, ${roots.length} landing/lookbook documents, About and contact. Currency: ${currency}.`);
  console.log("Product identities, names, slugs, galleries and existing numeric prices are preserved. All seeded content will be Published.");
  if (!apply) { console.log("Read-only preview passed. Use --apply to enrich and publish in one transaction."); return; }
  const identities = products.map((item) => ({ id: item.id, name: item.name, slug: item.slug, images: item.images.map((image) => image.mediaId) }));
  let changedProducts = 0; let changedStories = 0; let changedDocuments = 0; let changedPages = 0;
  await database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(118329, 3)`;
    // Match CMS lock order: catalog rows, media, then landing publication.
    await tx.$queryRaw`SELECT id FROM product ORDER BY id FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM blog ORDER BY id FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM media ORDER BY id FOR UPDATE`;
    await tx.$queryRaw`SELECT id FROM "Site" WHERE id='arusa' FOR UPDATE`;
    const currentProducts = await tx.product.findMany({ include: includeImages, orderBy: { slug: "asc" } });
    const currentStories = await tx.blog.findMany({ orderBy: { slug: "asc" } });
    const currentSettings = await tx.siteSettings.findUnique({ where: { id: "site" } });
    const seedCurrency = currentSettings?.currency ?? DEFAULT_SITE.currency;
    for (const item of currentProducts) {
      const input = planProduct(item, seedCurrency);
      const { mediaIds, ...data } = input;
      const linked = await tx.contentDocument.findUnique({ where: { id: item.id }, select: { status: true, publishedRevisionId: true, draftRevisionId: true } });
      const changed = productChanged(item, input);
      if (changed) {
        await tx.product.update({ where: { id: item.id }, data: { ...data, publishedSnapshot: json(input), version: { increment: 1 } } });
        await syncUsages(tx, "product", item.id, [...mediaIds, ...richTextMediaIds(input.description)]);
        changedProducts++;
      }
      if (changed || linked?.status !== "PUBLISHED" || linked.publishedRevisionId !== linked.draftRevisionId) {
        await syncCatalogDocument(tx, actor.userId, "PRODUCT", item.id, { updateLanding: false }); changedDocuments++;
      }
    }
    for (const item of currentStories) {
      const input = planStory(item);
      if (!hasRichContent(input.content)) input.content = genericStory(item.title);
      const changed = storyChanged(item, input);
      const linked = await tx.contentDocument.findUnique({ where: { id: item.id }, select: { status: true, publishedRevisionId: true, draftRevisionId: true } });
      if (changed) {
        await tx.blog.update({ where: { id: item.id }, data: { ...input, authorId: item.authorId ?? actor.userId, publishedAt: item.publishedAt ?? new Date(), publishedSnapshot: json(input), version: { increment: 1 } } });
        await syncUsages(tx, "blog", item.id, [...(input.coverId ? [input.coverId] : []), ...richTextMediaIds(input.content)]);
        changedStories++;
      }
      if (changed || linked?.status !== "PUBLISHED" || linked.publishedRevisionId !== linked.draftRevisionId) {
        await syncCatalogDocument(tx, actor.userId, "STORY", item.id, { updateLanding: false }); changedDocuments++;
      }
    }
    const about = await tx.aboutPage.findUnique({ where: { id: "about" } });
    const content = about && hasRichContent(parseRichText(about.content)) ? parseRichText(about.content) : aboutContent;
    const snapshot = json({ content, status: "PUBLISHED" });
    if (!about) { await tx.aboutPage.create({ data: { id: "about", content: json(content), status: "PUBLISHED", publishedSnapshot: snapshot } }); changedPages++; }
    else if (about.status !== "PUBLISHED" || !isDeepStrictEqual(about.publishedSnapshot, snapshot)) { await tx.aboutPage.update({ where: { id: "about" }, data: { content: json(content), status: "PUBLISHED", publishedSnapshot: snapshot, version: { increment: 1 } } }); changedPages++; }
    if (!about || about.status !== "PUBLISHED" || !isDeepStrictEqual(about.publishedSnapshot, snapshot)) await syncUsages(tx, "about", "about", richTextMediaIds(content));
    if (!await tx.contactSettings.findUnique({ where: { id: "contact" } })) { await tx.contactSettings.create({ data: { id: "contact", ...contactSeed } }); changedPages++; }
    if (!currentSettings) { const { version: _version, ...defaults } = DEFAULT_SITE; void _version; await tx.siteSettings.create({ data: { id: "site", ...defaults, marketplaceEnabled: true } }); }
    else if (!currentSettings.marketplaceEnabled) await tx.siteSettings.update({ where: { id: "site" }, data: { marketplaceEnabled: true, version: { increment: 1 } } });
    const landing = await tx.contentDocument.findMany({ where: { kind: { in: ["SITE", "HOME", "LOOKBOOK"] }, archivedAt: null }, include: { draftRevision: true }, orderBy: { kind: "asc" } });
    for (const row of landing) {
      if (!row.draftRevision) throw new Error("A landing document is incomplete.");
      const payload = parseContentPayload(row.kind, row.draftRevision.payload);
      if (row.kind === "LOOKBOOK" && "image" in payload && "metadata" in payload) {
        const image = payload.image.desktop;
        payload.image = { desktop: { mediaId: image.mediaId, alt: image.alt, decorative: image.decorative }, mobile: { mediaId: image.mediaId, alt: image.alt, decorative: image.decorative } };
      }
      if (row.status !== "PUBLISHED" || row.publishedRevisionId !== row.draftRevisionId || !isDeepStrictEqual(row.draftRevision.payload, json(payload))) {
        await writeDraft(tx, actor.userId, row.id, { expectedVersion: row.version, copyReviewed: false, status: "PUBLISHED", payload }); changedDocuments++;
      }
    }
    const site = await tx.site.findUniqueOrThrow({ where: { id: "arusa" } });
    if (changedDocuments > 0 || !site.publicSnapshot) await updateLandingPublication(tx);
    const published = await tx.site.findUniqueOrThrow({ where: { id: "arusa" }, select: { publicSnapshot: true } });
    publicSnapshotSchema.parse(published.publicSnapshot);
    const after = await tx.product.findMany({ include: includeImages, orderBy: { slug: "asc" } });
    assert.deepEqual(after.map((item) => ({ id: item.id, name: item.name, slug: item.slug, images: item.images.map((image) => image.mediaId) })), identities);
    assert.equal(after.filter((item) => item.status === "PUBLISHED").length, identities.length);
    assert.equal(await tx.blog.count({ where: { status: "PUBLISHED" } }), currentStories.length);
  }, { timeout: 120000, maxWait: 10000 });
  console.log(`Complete seed committed: ${changedProducts} products enriched, ${changedStories} stories enriched, ${changedDocuments} landing documents synchronized, ${changedPages} supporting pages created/updated. No products or gallery files were replaced.`);
};

seed().catch((error) => {
  console.error(error instanceof Error ? error.message : "Complete seed failed. The transaction was rolled back.");
  process.exitCode = 1;
}).finally(() => database.$disconnect());
