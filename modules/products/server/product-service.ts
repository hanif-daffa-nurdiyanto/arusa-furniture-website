import { syncCatalogDocument, assertCatalogDeletion } from "@/modules/cms/server/catalog-bridge";
import { richTextMediaIds } from "@/shared/rich-text/document";
import "server-only";
import { io } from "next/cache";

import { getDatabase } from "@/shared/lib/prisma";
import { getCmsSession } from "@/modules/auth";
import { replaceMediaUsages } from "@/modules/library/server";
import { toRichDocument } from "@/shared/rich-text/document";
import { Prisma } from "@/shared/generated/prisma/client";
import type { Product, ProductFilters, ProductInput, ProductList, PublicProduct, PublicProductDetail } from "../types";
import { ProductError, parseProductInput, SLUG_PATTERN } from "../lib/product-validation";

const imageInclude = { images: { orderBy: { position: "asc" as const }, include: { media: true } } };
type ProductRecord = Prisma.ProductGetPayload<{ include: typeof imageInclude }>;

const productPublication = (item: ProductRecord): ProductInput | null => item.publishedSnapshot ? parseProductInput(item.publishedSnapshot) : item.status === "PUBLISHED" ? parseProductInput({ ...item, mediaIds: item.images.map((image) => image.mediaId) }) : null;
const toProduct = (item: ProductRecord): Product => ({
  published: productPublication(item), id: item.id, name: item.name, slug: item.slug, summary: item.summary, description: toRichDocument(item.description),
  price: item.price, discount: item.discount, category: item.category, status: item.status, version: item.version, updatedAt: item.updatedAt.toISOString(),
  images: item.images.filter(({ media }) => media.status === "READY").map(({ media }) => ({ id: media.id, alt: media.alt, name: media.name })),
});
const toPublicProduct = (item: ProductRecord): PublicProduct => {
  const { name, slug, summary, category, images, price, discount } = toProduct(item);
  return { name, slug, summary, category, images, price, discount };
};

const assertProductAdmin = async () => {
  if (!await getCmsSession()) throw new ProductError("Session berakhir. Silakan login kembali.", 401);
};

const listProducts = async (filters: ProductFilters, admin = false): Promise<ProductList<Product> | ProductList<PublicProduct>> => {
  if (admin) await assertProductAdmin();
  await io();
  const database = getDatabase();
  const visibility: Prisma.ProductWhereInput = admin ? { ...(filters.status && { status: filters.status }) } : { status: "PUBLISHED" };
  const where: Prisma.ProductWhereInput = {
    ...visibility, ...(filters.category && { category: filters.category }),
    ...(filters.search && { OR: [{ name: { contains: filters.search, mode: "insensitive" } }, { summary: { contains: filters.search, mode: "insensitive" } }] }),
  };
  const [items, total, categories] = await database.$transaction([
    database.product.findMany({ where, include: imageInclude, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 12, skip: (filters.page - 1) * 12 }),
    database.product.count({ where }),
    database.product.findMany({ where: visibility, select: { category: true }, distinct: ["category"], orderBy: { category: "asc" } }),
  ]);
  return { items: admin ? items.map(toProduct) : items.map(toPublicProduct), total, page: filters.page, pageSize: 12, categories: categories.map((item) => item.category) };
};

const getAdminProduct = async (id: string) => {
  await assertProductAdmin();
  const item = await getDatabase().product.findUnique({ where: { id }, include: imageInclude });
  if (!item) throw new ProductError("Produk tidak ditemukan.", 404);
  return toProduct(item);
};

const saveProduct = async (input: ProductInput, id?: string) => {
  await assertProductAdmin();
  const session = (await getCmsSession())!;
  return getDatabase().$transaction(async (transaction) => {
    const { mediaIds, version, ...data } = input;
    const previous = id ? await transaction.product.findUnique({ where: { id }, include: imageInclude }) : null;
    const published = data.status === "PUBLISHED" ? { ...data, mediaIds } : previous && productPublication(previous);
    const publishedSnapshot = published ? published as Prisma.InputJsonValue : Prisma.DbNull;
    let product;
    if (id) {
      const result = await transaction.product.updateMany({ where: { id, version }, data: { ...data, publishedSnapshot, version: { increment: 1 } } });
      if (result.count === 0) throw new ProductError("Produk sudah berubah atau dihapus. Muat ulang editor sebelum menyimpan.", 409);
      product = await transaction.product.findUniqueOrThrow({ where: { id } });
    } else {
      product = await transaction.product.create({ data: { ...data, publishedSnapshot } });
    }
    await replaceMediaUsages(transaction, "product", product.id, [...mediaIds, ...richTextMediaIds(data.description), ...(published?.mediaIds || []), ...(published ? richTextMediaIds(published.description) : [])]);
    await transaction.productImage.deleteMany({ where: { productId: product.id } });
    if (mediaIds.length > 0) await transaction.productImage.createMany({ data: mediaIds.map((mediaId, position) => ({ productId: product.id, mediaId, position })) });
    await syncCatalogDocument(transaction, session.user.id, "PRODUCT", product.id);
    return toProduct(await transaction.product.findUniqueOrThrow({ where: { id: product.id }, include: imageInclude }));
  }, { timeout: 60000 });
};

const deleteProduct = async (id: string, version: number) => {
  await assertProductAdmin();
  await getDatabase().$transaction(async (transaction) => {
    const rows = await transaction.$queryRaw<{ id: string; version: number }[]>(Prisma.sql`SELECT id, version FROM product WHERE id = ${id} FOR UPDATE`);
    if (rows.length === 0) throw new ProductError("Produk tidak ditemukan.", 404);
    if (rows[0].version !== version) throw new ProductError("Produk sudah berubah. Muat ulang sebelum menghapus.", 409);
    await replaceMediaUsages(transaction, "product", id, []);
    await assertCatalogDeletion(transaction, id);
    await transaction.product.delete({ where: { id } });
  });
};

const getPublicProduct = async (slug: string, reviewPage = 1): Promise<PublicProductDetail | null> => {
  if (slug.length > 160 || !SLUG_PATTERN.test(slug)) return null;
  await io();
  const database = getDatabase();
  return database.$transaction(async (transaction) => {
    const item = await transaction.product.findFirst({ where: { slug, status: "PUBLISHED" }, include: imageInclude });
    if (!item) return null;
    const summary = await transaction.review.aggregate({ where: { productId: item.id }, _avg: { rating: true }, _count: true });
    const reviews = await transaction.review.findMany({ where: { productId: item.id }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 10, skip: (reviewPage - 1) * 10 });
    return {
      ...toPublicProduct(item), description: toRichDocument(item.description), reviewPage,
      reviews: reviews.map(({ id, reviewerName, rating, content, createdAt }) => ({ id, reviewerName, rating, content, createdAt: createdAt.toISOString() })),
      reviewTotal: summary._count, averageRating: summary._avg.rating,
    };
  });
};

export { listProducts, getAdminProduct, saveProduct, deleteProduct, getPublicProduct };
