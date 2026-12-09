import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/lib/prisma";
import { adminJson, readAdminJson, withCmsAdminRequest } from "@/shared/lib/cms-admin-request";
import { RequestError } from "@/shared/lib/request-error";
import { CURRENCIES } from "@/shared/site/site-config";
import { getSiteSettings } from "./site-settings";

const handleSettingsGet = (request: Request) => withCmsAdminRequest(request, async () => adminJson(await getSiteSettings()));
const handleSettingsUpdate = (request: Request) => withCmsAdminRequest(request, async () => {
  const input = await readAdminJson(request);
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const fields: Record<string, string> = {};
  if (!name || name.length > 100) fields.name = "Nama website wajib diisi, maksimal 100 karakter.";
  if (input.language !== "id" && input.language !== "en") fields.language = "Bahasa tidak valid.";
  if (typeof input.marketplaceEnabled !== "boolean") fields.marketplaceEnabled = "Pengaturan marketplace tidak valid.";
  if (typeof input.blogShowIndex !== "boolean") fields.blogShowIndex = "Pengaturan indeks blog tidak valid.";
  if (!CURRENCIES.some((currency) => currency === input.currency)) fields.currency = "Mata uang tidak valid.";
  if (!Number.isSafeInteger(input.version) || Number(input.version) < 0) throw new RequestError("Versi tidak valid. Muat ulang editor.", 422);
  if (Object.keys(fields).length > 0) throw new RequestError("Periksa pengaturan situs.", 422, fields);
  const data = { name, language: input.language as string, theme: "arusa", blogShowIndex: input.blogShowIndex as boolean, marketplaceEnabled: input.marketplaceEnabled as boolean, currency: input.currency as string };
  try {
    const saved = await getDatabase().$transaction(async (transaction) => {
      if (input.version === 0) return transaction.siteSettings.create({ data: { id: "site", ...data } });
      const result = await transaction.siteSettings.updateMany({ where: { id: "site", version: Number(input.version) }, data: { ...data, version: { increment: 1 } } });
      if (result.count !== 1) throw new RequestError("Pengaturan sudah berubah. Muat ulang editor.", 409);
      return transaction.siteSettings.findUniqueOrThrow({ where: { id: "site" } });
    });
    revalidateTag("site-settings", { expire: 0 });
    revalidatePath("/", "layout");
    return adminJson({ name: saved.name, language: saved.language, theme: saved.theme, blogShowIndex: saved.blogShowIndex, marketplaceEnabled: saved.marketplaceEnabled, currency: saved.currency, version: saved.version });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new RequestError("Pengaturan sudah dibuat. Muat ulang editor.", 409);
    throw error;
  }
});

export { handleSettingsGet, handleSettingsUpdate };
