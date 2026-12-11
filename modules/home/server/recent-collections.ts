import "server-only";

import { getDatabase } from "@/shared/server/database";
import type { HomeContent } from "../types";
import type { ProductDto, StoryDto, LookbookDto } from "@/modules/content";
import { discountedPrice } from "@/modules/marketplace/lib/pricing";
import { richText } from "@/modules/cms/server/catalog-bridge";

const homeCollectionSlots = { featured: 4, highlight: 1, lifestyle: 2, lookbookProducts: 8, stories: 4 } as const;
const applyRecentCollections = async <T extends HomeContent>(content: T): Promise<T> => {
  const db = getDatabase();
  const [rows, articles, books, settings] = await Promise.all([
    db.product.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 300, include: { images: { where: { media: { status: "READY" } }, orderBy: { position: "asc" }, take: 1, include: { media: true } } } }),
    db.blog.findMany({ where: { status: "PUBLISHED", cover: { status: "READY" } }, orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "desc" }], take: homeCollectionSlots.stories, include: { cover: true } }),
    db.contentDocument.findMany({ where: { kind: "LOOKBOOK", status: "PUBLISHED", archivedAt: null, publishedRevisionId: { not: null } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100, include: { publishedRevision: true } }),
    db.siteSettings.findUnique({ where: { id: "site" }, select: { currency: true } }),
  ]);
  const assets = await db.mediaAsset.findMany({ where: { status: "READY", archivedAt: null }, select: { id: true, width: true, height: true } });
  const image = (id: string, src: string, alt: string) => {
    const asset = assets.find((item) => item.id === id);
    return asset?.width && asset.height ? { src, alt, width: asset.width, height: asset.height, decorative: false } : null;
  };
  const currency = settings?.currency ?? "IDR";
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 0;
  const products: ProductDto[] = rows.flatMap((row) => {
    const cover = row.images[0]?.media;
    const coverImage = cover && image(cover.id, `/api/products/${row.slug}/images/${cover.id}`, cover.alt || row.name);
    if (!coverImage) return [];
    return [{ id: row.id, slug: row.slug, name: row.name, description: richText(row.description).slice(0, 2000), image: coverImage, price: row.price === null ? { kind: "display" as const, label: "On request" } : { kind: "money" as const, amountMinor: Math.round(discountedPrice(row.price, row.discount, currency) * 10 ** digits), currency } }];
  });
  const stories: StoryDto[] = articles.flatMap((row) => {
    const cover = row.cover;
    const coverImage = cover?.status === "READY" && image(cover.id, `/api/blog/${row.slug}/images/${cover.id}`, cover.alt || row.title);
    if (!coverImage) return [];
    return [{ id: row.id, slug: row.slug, title: row.title, excerpt: row.summary || row.title, body: richText(row.content).split("\n").filter(Boolean), image: { desktop: coverImage, mobile: coverImage } }];
  });
  const latestProductIds = products.slice(0, homeCollectionSlots.lookbookProducts).map((item) => item.id);
  const lookbooks: LookbookDto[] = books.flatMap((row, index) => {
    const payload = row.publishedRevision?.payload as { title: string; description: string; image: { desktop: { mediaId: string; alt: string } }; metadata: { label: string; value: string }[]; productRefs: { documentId: string }[] } | undefined;
    if (!payload) return [];
    const cover = image(payload.image.desktop.mediaId, `/api/lookbooks/${row.slug}/images/${payload.image.desktop.mediaId}`, payload.image.desktop.alt || payload.title);
    if (!cover) return [];
    return [{ id: row.id, slug: row.slug, title: payload.title, description: payload.description, metadata: payload.metadata, image: { desktop: cover, mobile: cover }, productIds: index === 0 ? latestProductIds : payload.productRefs.map((ref) => ref.documentId).filter((id) => products.some((product) => product.id === id)) }];
  });
  const sections = content.home.sections.flatMap<HomeContent["home"]["sections"][number]>((section) => {
    switch (section.type) {
      case "featured-products": return products.length > 0 ? [{ ...section, data: { ...section.data, productIds: products.slice(0, homeCollectionSlots.featured).map((item) => item.id) } }] : [];
      case "product-highlight": return products.length > 0 ? [{ ...section, data: { ...section.data, productId: products[0].id } }] : [];
      case "lifestyle": return products.length >= homeCollectionSlots.lifestyle ? [{ ...section, data: { ...section.data, productIds: products.slice(0, homeCollectionSlots.lifestyle).map((item) => item.id) } }] : [];
      case "stories": return stories.length > 0 ? [{ ...section, data: { ...section.data, featuredStoryId: stories[0].id, storyIds: stories.slice(1, homeCollectionSlots.stories).map((item) => item.id) } }] : [];
      case "lookbook": return lookbooks.length > 0 ? [{ ...section, data: { ...section.data, lookbookId: lookbooks[0].id } }] : [];
      default: return [section];
    }
  });
  return { ...content, products, stories, lookbooks, home: { ...content.home, sections } } as T;
};

export { applyRecentCollections, homeCollectionSlots };
