import { syncCatalogDocument, assertCatalogDeletion } from "@/modules/cms/server/catalog-bridge";
import { richTextMediaIds } from "@/shared/rich-text/document";
import "server-only";
import { cache } from "react";
import { io } from "next/cache";

import { Prisma } from "@/shared/generated/prisma/client";
import { getCmsSession } from "@/modules/auth";
import { replaceMediaUsages } from "@/modules/library/server";
import { getDatabase } from "@/shared/lib/prisma";
import { parseRichText } from "@/shared/rich-text/validation";
import type { Blog, BlogSummary, BlogFilters, BlogInput, BlogList, PublicBlog } from "../types";
import { BlogError, parseBlogInput, SLUG_PATTERN } from "../lib/blog-validation";

type BlogRecord = Prisma.BlogGetPayload<{ include: { cover: true; author: { select: { name: true } } } }>;
const authorSelect = { select: { name: true } } as const;
const listSelect = { id: true, title: true, slug: true, summary: true, seoTitle: true, seoDescription: true, status: true, coverId: true, publishedAt: true, version: true, updatedAt: true, cover: true, author: authorSelect } as const;
type BlogSummaryRecord = Prisma.BlogGetPayload<{ select: typeof listSelect }>;
const toPublicBlog = (item: BlogSummaryRecord): PublicBlog => ({
  author: item.author ? { name: item.author.name } : null,
  title: item.title, slug: item.slug, summary: item.summary, publishedAt: item.publishedAt?.toISOString() || null,
  cover: item.cover?.status === "READY" ? { id: item.cover.id, alt: item.cover.alt, name: item.cover.name } : null,
});
const toBlogSummary = (item: BlogSummaryRecord): BlogSummary => ({
  ...toPublicBlog(item), id: item.id, coverId: item.coverId,
  seoTitle: item.seoTitle, seoDescription: item.seoDescription,
  status: item.status, version: item.version, updatedAt: item.updatedAt.toISOString(),
});
const blogPublication = (item: BlogRecord): BlogInput | null => item.publishedSnapshot ? parseBlogInput(item.publishedSnapshot) : item.status === "PUBLISHED" ? parseBlogInput(item) : null;
const toBlog = (item: BlogRecord): Blog => ({ ...toBlogSummary(item), content: parseRichText(item.content), published: blogPublication(item) });
const assertBlogAdmin = async () => { const session = await getCmsSession(); if (!session) throw new BlogError("Session berakhir. Silakan login kembali.", 401); return session; };

const listBlogs = async (filters: BlogFilters, admin = false): Promise<BlogList<BlogSummary> | BlogList<PublicBlog>> => {
  if (admin) await assertBlogAdmin();
  // Prisma may generate synchronous transaction IDs before its first async query.
  await io();
  const where: Prisma.BlogWhereInput = {
    ...(admin ? filters.status && { status: filters.status } : { status: "PUBLISHED" }),
    ...(filters.search && { OR: [{ title: { contains: filters.search, mode: "insensitive" } }, { summary: { contains: filters.search, mode: "insensitive" } }] }),
  };
  const database = getDatabase();
  const [items, total] = await database.$transaction([
    database.blog.findMany({ where, select: listSelect, take: 12, skip: (filters.page - 1) * 12, orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "desc" }] }),
    database.blog.count({ where }),
  ]);
  return { items: admin ? items.map(toBlogSummary) : items.map(toPublicBlog), total, page: filters.page, pageSize: 12 };
};
const getAdminBlog = async (id: string) => {
  await assertBlogAdmin();
  const item = await getDatabase().blog.findUnique({ where: { id }, include: { cover: true, author: authorSelect } });
  if (!item) throw new BlogError("Artikel tidak ditemukan.", 404);
  return toBlog(item);
};
const saveBlog = async (input: BlogInput, id?: string) => {
  const session = await assertBlogAdmin();
  return getDatabase().$transaction(async (transaction) => {
    const { version, coverId, content, ...data } = input;
    const previous = id ? await transaction.blog.findUnique({ where: { id }, include: { cover: true, author: authorSelect } }) : null;
    const published = data.status === "PUBLISHED" ? { ...data, content, coverId } : previous && blogPublication(previous);
    const publishedSnapshot = published ? published as Prisma.InputJsonValue : Prisma.DbNull;
    let current: { id: string; publishedAt: Date | null };
    if (id) {
      const result = await transaction.blog.updateMany({ where: { id, version }, data: { ...data, content, publishedSnapshot, version: { increment: 1 } } });
      if (result.count === 0) throw new BlogError("Artikel sudah berubah atau dihapus. Muat ulang editor.", 409);
      current = await transaction.blog.findUniqueOrThrow({ where: { id } });
    } else {
      current = await transaction.blog.create({ data: { ...data, content, publishedSnapshot, authorId: session.user.id } });
    }
    await replaceMediaUsages(transaction, "blog", current.id, [...(coverId ? [coverId] : []), ...richTextMediaIds(content), ...(published?.coverId ? [published.coverId] : []), ...(published ? richTextMediaIds(published.content) : [])]);
    // Keep the first publication date through subsequent edits and draft/publish cycles.
    const publishedAt = data.status === "PUBLISHED" ? current.publishedAt || new Date() : current.publishedAt;
    await transaction.blog.update({ where: { id: current.id }, data: { coverId, publishedAt } });
    await syncCatalogDocument(transaction, session.user.id, "STORY", current.id);
    return toBlog(await transaction.blog.update({ where: { id: current.id }, data: { coverId, publishedAt }, include: { cover: true, author: authorSelect } }));
  }, { timeout: 60000 });
};
const deleteBlog = async (id: string, version: number) => {
  await assertBlogAdmin();
  await getDatabase().$transaction(async (transaction) => {
    const rows = await transaction.$queryRaw<{ id: string; version: number }[]>(Prisma.sql`SELECT id, version FROM blog WHERE id = ${id} FOR UPDATE`);
    if (rows.length === 0) throw new BlogError("Artikel tidak ditemukan.", 404);
    if (rows[0].version !== version) throw new BlogError("Artikel sudah berubah. Muat ulang sebelum menghapus.", 409);
    await replaceMediaUsages(transaction, "blog", id, []);
    await assertCatalogDeletion(transaction, id);
    await transaction.blog.delete({ where: { id } });
  });
};
const getPublicBlog = cache(async (slug: string) => {
  if (slug.length > 160 || !SLUG_PATTERN.test(slug)) return null;
  await io();
  const item = await getDatabase().blog.findFirst({ where: { slug, status: "PUBLISHED" }, include: { cover: true, author: authorSelect } });
  if (!item) return null;
  return { ...toPublicBlog(item), seoTitle: item.seoTitle, seoDescription: item.seoDescription, content: parseRichText(item.content) };
});

export { listBlogs, getAdminBlog, saveBlog, deleteBlog, getPublicBlog };
