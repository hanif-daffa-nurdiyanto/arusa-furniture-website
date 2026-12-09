import type { ProductFilters, ProductInput } from "../types";
import { toRichDocument } from "@/shared/rich-text/document";

class ProductError extends Error {
  constructor(message: string, public status = 400, public fields: Record<string, string> = {}) { super(message); }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const productId = (id: string) => {
  if (!UUID_PATTERN.test(id)) throw new ProductError("Produk tidak ditemukan.", 404);
  return id;
};

const parseProductInput = (data: unknown, updating = false): ProductInput => {
  if (!data || typeof data !== "object") throw new ProductError("Data produk tidak valid.");
  const value = data as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const text = (key: string, label: string, max: number, required = true) => {
    const result = typeof value[key] === "string" ? value[key].trim() : "";
    if ((required && !result) || result.length > max) fields[key] = `${label} ${required ? "wajib diisi, " : ""}maksimal ${max} karakter.`;
    return result;
  };
  const name = text("name", "Nama", 160);
  const slug = text("slug", "Slug", 160);
  if (!SLUG_PATTERN.test(slug)) fields.slug = "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung antar-kata.";
  const summary = text("summary", "Ringkasan", 500, false);
  let description;
  try { description = toRichDocument(value.description ?? ""); }
  catch (error) { fields.description = error instanceof Error ? error.message : "Deskripsi tidak valid."; }
  const category = text("category", "Kategori", 100);
  const price = value.price ?? null;
  const discount = value.discount ?? 0;
  if (price !== null && (!Number.isSafeInteger(price) || Number(price) < 0 || Number(price) > 2_000_000_000)) fields.price = "Harga harus bilangan bulat antara 0 dan 2.000.000.000.";
  if (!Number.isInteger(discount) || Number(discount) < 0 || Number(discount) > 100) fields.discount = "Diskon harus antara 0 dan 100 persen.";
  const status = value.status;
  if (status !== "DRAFT" && status !== "PUBLISHED") fields.status = "Status tidak valid.";
  const mediaIds = value.mediaIds;
  if (!Array.isArray(mediaIds) || mediaIds.length > 12 || mediaIds.some((id) => typeof id !== "string" || !UUID_PATTERN.test(id)) || new Set(mediaIds).size !== mediaIds.length) {
    fields.mediaIds = "Pilih maksimal 12 gambar berbeda dari library.";
  }
  if (updating && (!Number.isSafeInteger(value.version) || Number(value.version) < 1)) fields.version = "Versi produk tidak valid. Muat ulang editor.";
  if (Object.keys(fields).length > 0) throw new ProductError("Periksa kembali data produk.", 422, fields);
  return { name, slug, summary, description, category, price, discount, status, mediaIds, ...(updating && { version: value.version }) } as ProductInput;
};

const parseProductFilters = (params: URLSearchParams, admin = false): ProductFilters => {
  const search = (params.get("search") || "").trim();
  const category = (params.get("category") || "").trim();
  const page = Number(params.get("page") || "1");
  const status = admin ? params.get("status") || "" : "";
  if (search.length > 100 || category.length > 100 || !Number.isSafeInteger(page) || page < 1 || page > 100_000 || !["", "DRAFT", "PUBLISHED"].includes(status)) {
    throw new ProductError("Parameter pencarian tidak valid.");
  }
  return { search, category, page, status: status as ProductFilters["status"] };
};

export { ProductError, productId, parseProductInput, parseProductFilters, SLUG_PATTERN };
