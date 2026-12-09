import "server-only";

import type { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/server/database";
import { discountedPrice } from "@/modules/marketplace/lib/pricing";
import type { HomeContent } from "../types";

type LandingCatalogDatabase = Pick<Prisma.TransactionClient, "product" | "mediaAsset" | "siteSettings">;

// Only published catalog data may override the public landing snapshot or starter.
const applyCatalogProducts = async <T extends HomeContent>(content: T, database: LandingCatalogDatabase = getDatabase()): Promise<T> => {
  if (content.products.length === 0) return content;
  const ids = content.products.map((item) => item.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  const [products, settings] = await Promise.all([
    database.product.findMany({
      where: { status: "PUBLISHED", OR: [{ id: { in: ids } }, { slug: { in: content.products.map((item) => item.slug) } }] },
      select: { id: true, slug: true, price: true, discount: true, images: { orderBy: { position: "asc" }, take: 1, where: { media: { status: "READY" } }, select: { media: { select: { id: true, alt: true } } } } },
    }),
    database.siteSettings.findUnique({ where: { id: "site" }, select: { currency: true } }),
  ]);
  if (products.length === 0) return content;
  const mediaIds = products.flatMap((item) => item.images.map((image) => image.media.id));
  const assets = await database.mediaAsset.findMany({ where: { id: { in: mediaIds }, status: "READY", archivedAt: null }, select: { id: true, width: true, height: true } });
  const currency = settings?.currency ?? "IDR";
  const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 0;
  return {
    ...content,
    products: content.products.map((product) => {
      const item = products.find((row) => row.id === product.id || row.slug === product.slug);
      if (!item) return product;
      const cover = item.images[0]?.media;
      const asset = cover && assets.find((row) => row.id === cover.id);
      return {
        ...product,
        price: item.price === null ? { kind: "display" as const, label: "On request" } : { kind: "money" as const, amountMinor: Math.round(discountedPrice(item.price, item.discount, currency) * 10 ** digits), currency },
        ...(cover && asset?.width && asset.height && { image: {
          src: `/api/products/${item.slug}/images/${cover.id}`, width: asset.width, height: asset.height,
          alt: cover.alt || product.name, decorative: false,
        } }),
      };
    }),
  };
};

export { applyCatalogProducts };
