import { parseRichText } from "@/shared/rich-text/validation";
import type { BlogFilters, BlogInput } from "../types";

class BlogError extends Error {
  constructor(message: string, public status = 400, public fields: Record<string, string> = {}) { super(message); }
}
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const blogId = (id: string) => { if (!UUID_PATTERN.test(id)) throw new BlogError("Artikel tidak ditemukan.", 404); return id; };
const parseBlogInput = (data: unknown, updating = false): BlogInput => {
  if (!data || typeof data !== "object") throw new BlogError("Data artikel tidak valid.");
  const value = data as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const text = (key: string, label: string, max: number, required = true) => {
    const result = typeof value[key] === "string" ? value[key].trim() : "";
    if ((required && !result) || result.length > max) fields[key] = `${label} ${required ? "wajib diisi, " : ""}maksimal ${max} karakter.`;
    return result;
  };
  const title = text("title", "Judul", 160);
  const slug = text("slug", "Slug", 160);
  const summary = text("summary", "Ringkasan", 500, false);
  const seoTitle = text("seoTitle", "Meta title", 160, false);
  const seoDescription = text("seoDescription", "Meta description", 320, false);
  if (!SLUG_PATTERN.test(slug)) fields.slug = "Gunakan huruf kecil, angka, dan tanda hubung antar-kata.";
  if (value.status !== "DRAFT" && value.status !== "PUBLISHED") fields.status = "Status tidak valid.";
  if (value.coverId !== null && (typeof value.coverId !== "string" || !UUID_PATTERN.test(value.coverId))) fields.coverId = "Pilih cover dari media library.";
  if (updating && (!Number.isSafeInteger(value.version) || Number(value.version) < 1)) fields.version = "Versi tidak valid. Muat ulang editor.";
  let content;
  try { content = parseRichText(value.content); }
  catch (error) { fields.content = error instanceof Error ? error.message : "Konten tidak valid."; }
  if (!content || Object.keys(fields).length > 0) throw new BlogError("Periksa kembali data artikel.", 422, fields);
  return { title, slug, summary, seoTitle, seoDescription, content, status: value.status, coverId: value.coverId, ...(updating && { version: value.version }) } as BlogInput;
};
const parseBlogFilters = (params: URLSearchParams, admin = false): BlogFilters => {
  const search = (params.get("search") || "").trim();
  const page = Number(params.get("page") || "1");
  const status = admin ? params.get("status") || "" : "";
  if (search.length > 100 || !Number.isSafeInteger(page) || page < 1 || page > 100_000 || !["", "DRAFT", "PUBLISHED"].includes(status)) throw new BlogError("Parameter pencarian tidak valid.");
  return { search, page, status: status as BlogFilters["status"] };
};

export { BlogError, blogId, parseBlogInput, parseBlogFilters, SLUG_PATTERN };
