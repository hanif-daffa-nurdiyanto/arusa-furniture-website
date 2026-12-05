import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { readFile } from "node:fs/promises";
import { resolve, sep, basename } from "node:path";
import { getDatabase } from "../shared/server/database";
import { storeMedia } from "../modules/media/server/media-service";
import { CmsError } from "../shared/server/cms-error";
import { writeDraft } from "../modules/cms/server/documents";
import type { ContentKind } from "../modules/content";
import manifest from "../shared/assets/arusa-manifest.json";
import { brandStory, featuredProducts, introImages } from "../modules/home/data/home-content";
import { productHighlight, lifestyleProducts, lookbook, lookbookProducts } from "../modules/home/data/lookbook-content";
import { detailDescription, readerStories, newsletterContent, footerNavigation } from "../modules/home/data/editorial-content";

loadEnvConfig(process.cwd());

let phase = "configuration";
const seed = async () => {
  const database = getDatabase();
  try {
    const admin = await database.adminMembership.findUnique({ where: { bootstrapKey: "primary" } });
    if (!admin?.active || admin.role !== "ADMIN") throw new Error("Active primary admin required.");
    const paths = [...Object.values(manifest.images).map((image) => image.src), ...manifest.vectors.map((vector) => vector.src), ...manifest.videos.map((video) => video.src)];
    const media = new Map<string, string>();
    for (const src of paths) {
      if (!src) throw new Error("Source asset missing.");
      const path = resolve("public", src.slice(1));
      if (!path.startsWith(resolve("public/arusa") + sep)) throw new Error("Unexpected seed source.");
      phase = `media ${basename(src)}`;
      const asset = await storeMedia(admin.userId, await readFile(path), basename(src), `seed:media:${src}`, src.endsWith(".svg"));
      media.set(src, asset.id);
    }
    const image = (src: string, alt = "", decorative = true) => {
      const mediaId = media.get(src); if (!mediaId) throw new Error("Unknown seed media.");
      return { mediaId, alt: decorative ? "" : alt, decorative };
    };
    const responsive = (src: string, alt = "", mobileSrc = src, mobileAlt = alt, decorative = true) => ({ desktop: image(src, alt, decorative), mobile: image(mobileSrc, mobileAlt, decorative) });
    const heading = (text: string) => [{ text, italic: false }];
    const sectionAction = (label: string, sectionId: string) => ({ label, target: { kind: "section", sectionId } });
    let inserted = 0; let skipped = 0;
    const document = async (kind: ContentKind, slug: string, key: string, payload: unknown) => database.$transaction(async (tx) => {
      phase = `${kind.toLowerCase()} ${slug}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(118329, 2)`;
      const existing = await tx.contentDocument.findUnique({ where: { legacyKey: key } });
      if (existing) {
        if (!existing.draftRevisionId || existing.archivedAt) throw new Error("An existing seed document is incomplete or archived; resolve it before reseeding.");
        skipped++; return { documentId: existing.id, revisionId: existing.draftRevisionId };
      }
      const created = await tx.contentDocument.create({ data: { id: randomUUID(), kind, slug, legacyKey: key } });
      await tx.auditEvent.create({ data: { actorId: admin.userId, action: "DOCUMENT_CREATED", documentId: created.id, summary: "Imported starter content as an unreviewed draft." } });
      const revision = await writeDraft(tx, admin.userId, created.id, { expectedVersion: 0, copyReviewed: false, payload });
      inserted++; return { documentId: created.id, revisionId: revision.id };
    }, { timeout: 30000 });
    const productRefs = new Map<string, { documentId: string; revisionId: string }>();
    for (const [group, products] of [["featured", featuredProducts], ["lifestyle", lifestyleProducts], ["lookbook", lookbookProducts]] as const) {
      for (const product of products) {
        const key = `${group}-${product.id}`;
        productRefs.set(key, await document("PRODUCT", key, `seed:product:${key}`, { schemaVersion: 1, name: product.name, description: "", price: { kind: "display", label: product.priceLabel }, image: image(product.image.src, product.image.alt, false) }));
      }
    }
    const ref = (key: string) => { const value = productRefs.get(key); if (!value) throw new Error("Product mapping missing."); return value; };
    const stories = [];
    for (const story of readerStories) stories.push(await document("STORY", story.id, `seed:story:${story.id}`, { schemaVersion: 1, title: story.title, excerpt: story.excerpt, body: [story.excerpt], image: responsive(story.image.src, story.image.alt, story.image.mobileSrc, story.image.mobileAlt, false) }));
    const lookbookRef = await document("LOOKBOOK", "lookbook", "seed:lookbook:main", { schemaVersion: 1, title: "Lookbook", description: lookbook.description, image: responsive(lookbook.image.src, lookbook.image.alt, undefined, undefined, false), metadata: lookbook.metadata, productRefs: lookbookProducts.map((product) => ref(`lookbook-${product.id}`)) });
    const site = await document("SITE", "site", "seed:site", {
      schemaVersion: 1, name: "Arusa", locale: "en", seo: { title: "Arusa | Timeless furniture", description: "Seamless furniture with natural fabrics. Explore timeless pieces and considered details from Arusa." },
      logos: { header: responsive("/arusa/vectors/logo-header-desktop.svg", "Arusa", "/arusa/vectors/logo-header-mobile.svg", "Arusa", false), footer: responsive("/arusa/vectors/logo-footer-desktop.svg", "Arusa", "/arusa/vectors/logo-footer-mobile.svg", "Arusa", false) },
      navigation: [sectionAction("Shop all", "collection"), sectionAction("About", "about"), sectionAction("Lookbook", "lookbook"), sectionAction("Stories", "stories")],
      footerGroups: footerNavigation.map((group) => ({ title: group.title, links: group.links.map((link) => sectionAction(link.label, link.href.slice(1))) })),
    });
    const home = await document("HOME", "home", "seed:home", { schemaVersion: 1, sections: [
      { id: "home", type: "hero", enabled: true, data: { heading: [{ text: "Seamless ", italic: false }, { text: "furniture", italic: true }, { text: " with natural fabrics", italic: false }], video: { mediaId: media.get("/arusa/videos/hero.mp4") }, cta: sectionAction("Shop all", "collection") } },
      { id: "about", type: "intro", enabled: true, data: { heading: [{ text: "Creating ", italic: false }, { text: "perfect", italic: true }, { text: " lines and imposing presence", italic: false }], description: brandStory.description, cta: { label: "Read about us", target: { kind: "brand-story" } }, images: Object.fromEntries(introImages.map((item) => [item.id, responsive(item.src)])) } },
      { id: "collection", type: "featured-products", enabled: true, data: { title: "Enjoy our feature products", productRefs: featuredProducts.map((product) => ref(`featured-${product.id}`)), cta: sectionAction("Shop all", "collection") } },
      { id: "highlight-title", type: "product-highlight", enabled: true, data: { title: productHighlight.title, description: productHighlight.description, image: responsive(productHighlight.image.src, productHighlight.image.alt, undefined, undefined, false), productRef: ref("featured-native-light-chair") } },
      { id: "lifestyle", type: "lifestyle", enabled: true, data: { image: responsive("/arusa/images/lifestyle-background.png"), productRefs: lifestyleProducts.map((product) => ref(`lifestyle-${product.id}`)) } },
      { id: "lookbook", type: "lookbook", enabled: true, data: { lookbookRef, cta: sectionAction("Shop all", "collection") } },
      { id: "details", type: "details", enabled: true, data: { heading: heading("Every detail matter"), eyebrow: "We are specialized in adornments, that bring charm to any environment.", description: detailDescription, images: { main: responsive("/arusa/images/details-main.png"), secondaryTop: responsive("/arusa/images/details-secondary-top.png"), secondaryBottom: responsive("/arusa/images/details-secondary-bottom.png"), panorama: responsive("/arusa/images/details-panorama.png"), inset: image("/arusa/images/details-inset.png") } } },
      { id: "stories", type: "stories", enabled: true, data: { title: "Reader stories", featuredStoryRef: stories[0], storyRefs: stories.slice(1) } },
      { id: "newsletter", type: "newsletter", enabled: true, data: { heading: heading(newsletterContent.title), description: newsletterContent.description, background: responsive("/arusa/images/newsletter-background.png"), label: "Email address", placeholder: "you@example.com", buttonLabel: "Subscribe", mode: "demo" } },
    ] });
    void site; void home;
    console.log(`CMS import complete: ${media.size} media, ${inserted} documents created, ${skipped} existing documents preserved. All imported drafts require review; nothing published.`);
  } finally { await database.$disconnect(); }
};

seed().catch((error) => {
  const code = (error as { code?: string }).code;
  const detail = error instanceof CmsError ? error.message : /^P\d{4}$/.test(code ?? "") ? `Database validation failed (${code}). Existing content was preserved.` : "Check source validation and configuration. Existing content was preserved.";
  console.error(`CMS import failed at ${phase}: ${detail}`);
  process.exitCode = 1;
});
