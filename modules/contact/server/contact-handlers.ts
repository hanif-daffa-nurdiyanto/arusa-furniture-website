import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ContactError, parseContactMessage, parseContactSettings } from "../lib/contact-validation";
import { assertContactAdmin, createContactMessage, getContactSettings, listContactMessages, saveContactSettings, setContactMessageRead } from "./contact-service";

const contactJson = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store", ...(status === 429 && { "Retry-After": "600" }) } });
const withContactRequest = async (request: Request, admin: boolean, action: () => Promise<Response>) => {
  try {
    if (admin) await assertContactAdmin();
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      const header = admin ? "x-cms-request" : "x-contact-request";
      if (request.headers.get(header) !== "1" || (origin && origin !== new URL(process.env.BETTER_AUTH_URL!).origin)) throw new ContactError("Permintaan tidak diizinkan.", 403);
    }
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ContactError) return contactJson({ error: error.message, fields: error.fields }, error.status);
    return contactJson({ error: "Kontak gagal diproses. Silakan coba kembali." }, 500);
  }
};
const readContactJson = async (request: Request): Promise<Record<string, unknown>> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ContactError("Gunakan data JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new ContactError("Data kontak tidak valid.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32 * 1024) { await reader.cancel(); throw new ContactError("Data kontak terlalu besar.", 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try {
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data as Record<string, unknown>;
  } catch { throw new ContactError("Data kontak tidak valid."); }
};
const handleContactSubmit = (request: Request) => withContactRequest(request, false, async () => {
  const raw = await readContactJson(request);
  if (typeof raw.website === "string" && raw.website.trim()) return contactJson({ success: true }, 201);
  await createContactMessage(parseContactMessage(raw));
  return contactJson({ success: true }, 201);
});
const handleContactSettingsGet = (request: Request) => withContactRequest(request, true, async () => contactJson(await getContactSettings()));
const handleContactSettingsUpdate = (request: Request) => withContactRequest(request, true, async () => {
  const saved = await saveContactSettings(parseContactSettings(await readContactJson(request)));
  revalidatePath("/contact");
  revalidatePath("/cms/contact");
  return contactJson(saved);
});
const handleContactInbox = (request: Request) => withContactRequest(request, true, async () => {
  const page = Number(new URL(request.url).searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) throw new ContactError("Halaman tidak valid.");
  return contactJson(await listContactMessages(page));
});
const handleContactMessageRead = (request: Request, context: { params: Promise<{ id: string }> }) => withContactRequest(request, true, async () => {
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new ContactError("Pesan tidak ditemukan.", 404);
  const data = await readContactJson(request);
  if (typeof data.read !== "boolean") throw new ContactError("Status baca tidak valid.");
  await setContactMessageRead(id, data.read);
  return contactJson({ success: true });
});

export { handleContactSubmit, handleContactSettingsGet, handleContactSettingsUpdate, handleContactInbox, handleContactMessageRead };
