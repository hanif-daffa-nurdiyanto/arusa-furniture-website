import { CmsError } from "@/shared/server/cms-error";
import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { Prisma } from "@/shared/generated/prisma/client";
import { getCmsSession } from "@/modules/auth";
import { getPublishedProductMedia, MediaError } from "@/modules/library/server";
import { ProductError, parseProductFilters, parseProductInput, productId, SLUG_PATTERN } from "../lib/product-validation";
import { deleteProduct, getAdminProduct, listProducts, saveProduct } from "./product-service";

const productJson = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store" } });

const withProductRequest = async (request: Request, admin: boolean, action: () => Promise<Response>) => {
  try {
    if (admin && !await getCmsSession()) throw new ProductError("Session berakhir. Silakan login kembali.", 401);
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      if (request.headers.get("x-cms-request") !== "1" || (origin && origin !== new URL(process.env.BETTER_AUTH_URL!).origin)) {
        throw new ProductError("Permintaan tidak diizinkan.", 403);
      }
    }
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof CmsError) return productJson({ error: error.message }, error.status);
    if (error instanceof ProductError) return productJson({ error: error.message, fields: error.fields }, error.status);
    if (error instanceof MediaError) return productJson({ error: error.message, fields: error.status === 409 ? { mediaIds: error.message } : {} }, error.status);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return productJson({ error: "Slug sudah digunakan produk lain.", fields: { slug: "Gunakan slug yang berbeda." } }, 409);
    }
    return productJson({ error: "Produk gagal diproses. Silakan coba kembali." }, 500);
  }
};

const readProductJson = async (request: Request): Promise<unknown> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ProductError("Gunakan data JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new ProductError("Data produk tidak valid.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) { await reader.cancel(); throw new ProductError("Data produk terlalu besar.", 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new ProductError("Data produk tidak valid."); }
};

const revalidateProducts = () => {
  revalidatePath("/products");
  revalidatePath("/products/[slug]", "page");
};

type ProductContext = { params: Promise<{ id: string }> };
const handlePublicProducts = (request: Request) => withProductRequest(request, false, async () => (
  productJson(await listProducts(parseProductFilters(new URL(request.url).searchParams)))
));
const handleAdminProducts = (request: Request) => withProductRequest(request, true, async () => (
  productJson(await listProducts(parseProductFilters(new URL(request.url).searchParams, true), true))
));
const handleProductGet = (request: Request, context: ProductContext) => withProductRequest(request, true, async () => (
  productJson(await getAdminProduct(productId((await context.params).id)))
));
const handleProductCreate = (request: Request) => withProductRequest(request, true, async () => {
  const saved = await saveProduct(parseProductInput(await readProductJson(request)));
  revalidateProducts();
  return productJson(saved, 201);
});
const handleProductUpdate = (request: Request, context: ProductContext) => withProductRequest(request, true, async () => {
  const id = productId((await context.params).id);
  const saved = await saveProduct(parseProductInput(await readProductJson(request), true), id);
  revalidateProducts();
  return productJson(saved);
});
const handleProductDelete = (request: Request, context: ProductContext) => withProductRequest(request, true, async () => {
  const version = Number(new URL(request.url).searchParams.get("version"));
  if (!Number.isSafeInteger(version) || version < 1) throw new ProductError("Versi produk tidak valid.");
  await deleteProduct(productId((await context.params).id), version);
  revalidateProducts();
  return new Response(null, { status: 204 });
});
const handleProductImage = (request: Request, context: { params: Promise<{ slug: string; id: string }> }) => withProductRequest(request, false, async () => {
  const { slug, id } = await context.params;
  if (slug.length > 160 || !SLUG_PATTERN.test(slug)) throw new ProductError("Produk tidak ditemukan.", 404);
  return getPublishedProductMedia(slug, productId(id));
});

export { handlePublicProducts, handleAdminProducts, handleProductGet, handleProductCreate, handleProductUpdate, handleProductDelete, handleProductImage };
