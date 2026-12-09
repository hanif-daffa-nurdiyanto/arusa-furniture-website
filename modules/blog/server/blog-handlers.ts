import { CmsError } from "@/shared/server/cms-error";
import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { Prisma } from "@/shared/generated/prisma/client";
import { getCmsSession } from "@/modules/auth";
import { getPublishedBlogMedia, MediaError } from "@/modules/library/server";
import { BlogError, parseBlogFilters, parseBlogInput, blogId, SLUG_PATTERN } from "../lib/blog-validation";
import { deleteBlog, getAdminBlog, listBlogs, saveBlog } from "./blog-service";

const blogJson = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

const withBlogRequest = async (request: Request, admin: boolean, action: () => Promise<Response>) => {
  try {
    if (admin && !await getCmsSession()) throw new BlogError("Session berakhir. Silakan login kembali.", 401);
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      if (request.headers.get("x-cms-request") !== "1" || (origin && origin !== new URL(process.env.BETTER_AUTH_URL!).origin)) {
        throw new BlogError("Permintaan tidak diizinkan.", 403);
      }
    }
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof CmsError) return blogJson({ error: error.message }, error.status);
    if (error instanceof BlogError) return blogJson({ error: error.message, fields: error.fields }, error.status);
    if (error instanceof MediaError) return blogJson({ error: error.message, fields: error.status === 409 ? { coverId: error.message } : {} }, error.status);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return blogJson({ error: "Slug sudah digunakan artikel lain.", fields: { slug: "Gunakan slug yang berbeda." } }, 409);
    }
    return blogJson({ error: "Artikel gagal diproses. Silakan coba kembali." }, 500);
  }
};

const readBlogJson = async (request: Request): Promise<unknown> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new BlogError("Gunakan data JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new BlogError("Data artikel tidak valid.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) { await reader.cancel(); throw new BlogError("Data artikel terlalu besar.", 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new BlogError("Data artikel tidak valid."); }
};

const revalidateBlogs = () => {
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
};

type BlogContext = { params: Promise<{ id: string }> };
const handlePublicBlogs = (request: Request) => withBlogRequest(request, false, async () => (
  blogJson(await listBlogs(parseBlogFilters(new URL(request.url).searchParams)))
));
const handleAdminBlogs = (request: Request) => withBlogRequest(request, true, async () => (
  blogJson(await listBlogs(parseBlogFilters(new URL(request.url).searchParams, true), true))
));
const handleBlogGet = (request: Request, context: BlogContext) => withBlogRequest(request, true, async () => (
  blogJson(await getAdminBlog(blogId((await context.params).id)))
));
const handleBlogCreate = (request: Request) => withBlogRequest(request, true, async () => {
  const saved = await saveBlog(parseBlogInput(await readBlogJson(request)));
  revalidateBlogs();
  return blogJson(saved, 201);
});
const handleBlogUpdate = (request: Request, context: BlogContext) => withBlogRequest(request, true, async () => {
  const id = blogId((await context.params).id);
  const saved = await saveBlog(parseBlogInput(await readBlogJson(request), true), id);
  revalidateBlogs();
  return blogJson(saved);
});
const handleBlogDelete = (request: Request, context: BlogContext) => withBlogRequest(request, true, async () => {
  const version = Number(new URL(request.url).searchParams.get("version"));
  if (!Number.isSafeInteger(version) || version < 1) throw new BlogError("Versi artikel tidak valid.");
  await deleteBlog(blogId((await context.params).id), version);
  revalidateBlogs();
  return new Response(null, { status: 204 });
});
const handleBlogImage = (request: Request, context: { params: Promise<{ slug: string; id: string }> }) => withBlogRequest(request, false, async () => {
  const { slug, id } = await context.params;
  if (slug.length > 160 || !SLUG_PATTERN.test(slug)) throw new BlogError("Artikel tidak ditemukan.", 404);
  return getPublishedBlogMedia(slug, blogId(id));
});

export { handlePublicBlogs, handleAdminBlogs, handleBlogGet, handleBlogCreate, handleBlogUpdate, handleBlogDelete, handleBlogImage };
