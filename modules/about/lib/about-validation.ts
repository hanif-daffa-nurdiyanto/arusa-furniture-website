import { parseRichText } from "@/shared/rich-text/validation";
import type { AboutContent } from "../types";

class AboutError extends Error {
  constructor(message: string, public status = 400, public fields: Record<string, string> = {}) { super(message); }
}
const parseAboutContent = (raw: unknown): AboutContent => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new AboutError("Data halaman tentang tidak valid.");
  const value = raw as Record<string, unknown>;
  if (!Number.isSafeInteger(value.version) || Number(value.version) < 0) throw new AboutError("Versi tidak valid. Muat ulang editor.", 422);
  if (value.status !== "DRAFT" && value.status !== "PUBLISHED") throw new AboutError("Status tidak valid.", 422);
  try { return { content: parseRichText(value.content), version: Number(value.version), status: value.status }; }
  catch (error) {
    const message = error instanceof Error ? error.message : "Konten tidak valid.";
    throw new AboutError("Periksa konten halaman tentang.", 422, { content: message });
  }
};

export { AboutError, parseAboutContent };
