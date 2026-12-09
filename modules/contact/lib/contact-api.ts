import { ContactError } from "./contact-validation";
import type { ContactInbox, ContactMessageInput, ContactSettings } from "../types";

const contactRequest = async <T>(url: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(url, { ...options, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ContactError(data?.error || "Permintaan kontak gagal.", response.status, data?.fields);
  return data;
};
const sendContactMessage = (input: ContactMessageInput & { website: string }) => contactRequest<{ success: true }>("/api/contact", {
  method: "POST", headers: { "Content-Type": "application/json", "X-Contact-Request": "1" }, body: JSON.stringify(input),
});
const updateContactSettings = (input: ContactSettings) => contactRequest<ContactSettings>("/api/cms/contact", {
  method: "PATCH", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input),
});
const fetchContactInbox = (page: number, signal: AbortSignal) => contactRequest<ContactInbox>(`/api/cms/contact/messages?page=${page}`, { signal });
const updateMessageRead = ({ id, read }: { id: string; read: boolean }) => contactRequest<{ success: true }>(`/api/cms/contact/messages/${id}`, {
  method: "PATCH", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify({ read }),
});

export { sendContactMessage, updateContactSettings, fetchContactInbox, updateMessageRead };
