import type { ContactDetails, ContactMessageInput, ContactSettings } from "../types";

class ContactError extends Error {
  constructor(message: string, public status = 400, public fields: Record<string, string> = {}) { super(message); }
}
const EMPTY_CONTACT: ContactSettings = { email: "", phone: "", address: "", mapEmbedUrl: "", version: 0 };
const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const inputRecord = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ContactError("Data kontak tidak valid.");
  return value as Record<string, unknown>;
};
const normalizeMapEmbed = (raw: string) => {
  if (!raw.trim()) return "";
  const source = raw.trim().startsWith("<iframe") ? raw.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1] : raw.trim();
  if (!source) throw new ContactError("Gunakan URL embed atau kode iframe Google Maps.", 422, { mapEmbedUrl: "URL embed tidak ditemukan." });
  try {
    const url = new URL(source.replaceAll("&amp;", "&"));
    const validHost = ["www.google.com", "maps.google.com", "www.google.co.id"].includes(url.hostname);
    const validPath = /^\/maps\/embed(?:\/|$)/.test(url.pathname) || (/^\/maps\/?$/.test(url.pathname) && url.searchParams.get("output") === "embed");
    if (url.protocol !== "https:" || !validHost || !validPath || url.username || url.password || url.port || url.href.length > 8192) throw new Error();
    return url.href;
  } catch { throw new ContactError("URL embed Google Maps tidak valid.", 422, { mapEmbedUrl: "Gunakan Google Maps → Bagikan → Sematkan peta. Tempel kode iframe atau URL src HTTPS-nya." }); }
};
const parseContactDetails = (raw: unknown): ContactDetails => {
  const value = inputRecord(raw);
  const fields: Record<string, string> = {};
  const text = (key: string, max: number) => {
    if (typeof value[key] !== "string" || value[key].length > max) fields[key] = `Isi maksimal ${max} karakter.`;
    return typeof value[key] === "string" ? value[key].trim() : "";
  };
  const email = text("email", 254);
  const phone = text("phone", 40);
  const address = text("address", 1000);
  const map = text("mapEmbedUrl", 8192);
  if (email && !emailPattern.test(email)) fields.email = "Masukkan alamat email yang valid.";
  if (phone && (!/^\+?[\d\s().-]+$/.test(phone) || phone.replace(/\D/g, "").length < 6)) fields.phone = "Masukkan nomor telepon yang valid.";
  if (Object.keys(fields).length > 0) throw new ContactError("Periksa informasi kontak.", 422, fields);
  return { email, phone, address, mapEmbedUrl: normalizeMapEmbed(map) };
};
const parseContactSettings = (raw: unknown): ContactSettings => {
  const value = inputRecord(raw);
  const details = parseContactDetails(value);
  if (!Number.isSafeInteger(value.version) || Number(value.version) < 0) throw new ContactError("Versi tidak valid. Muat ulang editor.", 422);
  return { ...details, version: Number(value.version) };
};
const parseContactMessage = (raw: unknown): ContactMessageInput => {
  const value = inputRecord(raw);
  const fields: Record<string, string> = {};
  const text = (key: string, label: string, max: number, required = true) => {
    const result = typeof value[key] === "string" ? value[key].trim() : "";
    if ((required && !result) || result.length > max || (value[key] !== undefined && typeof value[key] !== "string")) fields[key] = `${label} ${required ? "wajib diisi, " : ""}maksimal ${max} karakter.`;
    return result;
  };
  const name = text("name", "Nama", 100);
  const company = text("company", "Perusahaan", 160, false);
  const email = text("email", "Email", 254).toLowerCase();
  const message = text("message", "Pesan", 5000);
  if (!emailPattern.test(email)) fields.email = "Masukkan alamat email yang valid.";
  if (Object.keys(fields).length > 0) throw new ContactError("Periksa kembali form kontak.", 422, fields);
  return { name, company, email, message };
};

export { ContactError, EMPTY_CONTACT, normalizeMapEmbed, parseContactDetails, parseContactSettings, parseContactMessage };
