import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { io } from "next/cache";
import { getCmsSession } from "@/modules/auth";
import { getDatabase } from "@/shared/lib/prisma";
import { Prisma } from "@/shared/generated/prisma/client";
import { ContactError, EMPTY_CONTACT } from "../lib/contact-validation";
import type { ContactInbox, ContactMessageInput, ContactSettings } from "../types";

const assertContactAdmin = async () => {
  if (!await getCmsSession()) throw new ContactError("Session berakhir. Silakan login kembali.", 401);
};
const getContactSettings = async (): Promise<ContactSettings> => {
  await io();
  const record = await getDatabase().contactSettings.findUnique({ where: { id: "contact" } });
  if (!record) return { ...EMPTY_CONTACT };
  const { email, phone, address, mapEmbedUrl, version } = record;
  return { email, phone, address, mapEmbedUrl, version };
};
const saveContactSettings = async (input: ContactSettings): Promise<ContactSettings> => {
  await assertContactAdmin();
  const { version, ...details } = input;
  try {
    return await getDatabase().$transaction(async (transaction) => {
      if (version === 0) return transaction.contactSettings.create({ data: { id: "contact", ...details } });
      const result = await transaction.contactSettings.updateMany({ where: { id: "contact", version }, data: { ...details, version: { increment: 1 } } });
      if (result.count !== 1) throw new ContactError("Informasi kontak sudah berubah. Muat ulang editor sebelum menyimpan.", 409);
      return transaction.contactSettings.findUniqueOrThrow({ where: { id: "contact" } });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ContactError("Informasi kontak sudah dibuat. Muat ulang editor.", 409);
    throw error;
  }
};
const createContactMessage = async (input: ContactMessageInput) => {
  const now = BigInt(Date.now());
  const cutoff = now - BigInt(10 * 60 * 1000);
  const key = `contact:${createHash("sha256").update(input.email).digest("hex")}`;
  await getDatabase().$transaction(async (transaction) => {
    // Atomic fixed-window rate limit shared by server processes, without trusting proxy IP headers.
    const rows = await transaction.$queryRaw<{ count: number }[]>(Prisma.sql`
      INSERT INTO "rate-limit" (id, key, count, "lastRequest") VALUES (${randomUUID()}, ${key}, 1, ${now})
      ON CONFLICT (key) DO UPDATE SET
        count = CASE WHEN "rate-limit"."lastRequest" <= ${cutoff} THEN 1 ELSE "rate-limit".count + 1 END,
        "lastRequest" = CASE WHEN "rate-limit"."lastRequest" <= ${cutoff} THEN ${now} ELSE "rate-limit"."lastRequest" END
      RETURNING count
    `);
    if (rows[0].count > 5) throw new ContactError("Terlalu banyak pesan dari email ini. Coba lagi dalam 10 menit.", 429);
    await transaction.contactMessage.create({ data: input });
  });
};
const listContactMessages = async (page: number): Promise<ContactInbox> => {
  await assertContactAdmin();
  const [items, total, unread] = await getDatabase().$transaction([
    getDatabase().contactMessage.findMany({ take: 10, skip: (page - 1) * 10, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
    getDatabase().contactMessage.count(),
    getDatabase().contactMessage.count({ where: { readAt: null } }),
  ]);
  return { items: items.map((item) => ({ ...item, createdAt: item.createdAt.toISOString(), readAt: item.readAt?.toISOString() || null })), total, unread, page, pageSize: 10 };
};
const setContactMessageRead = async (id: string, read: boolean) => {
  await assertContactAdmin();
  const result = await getDatabase().contactMessage.updateMany({ where: { id }, data: { readAt: read ? new Date() : null } });
  if (result.count !== 1) throw new ContactError("Pesan tidak ditemukan.", 404);
};

export { assertContactAdmin, getContactSettings, saveContactSettings, createContactMessage, listContactMessages, setContactMessageRead };
