import { replaceMediaUsages } from "@/modules/library/server";
import { richTextMediaIds } from "@/shared/rich-text/document";
import "server-only";

import { io } from "next/cache";
import { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/lib/prisma";
import { getCmsSession } from "@/modules/auth";
import { EMPTY_DOCUMENT, parseRichText } from "@/shared/rich-text/validation";
import { AboutError, parseAboutContent } from "../lib/about-validation";
import type { AboutContent } from "../types";

const assertAboutAdmin = async () => {
  if (!await getCmsSession()) throw new AboutError("Session berakhir. Silakan login kembali.", 401);
};
const aboutPublication = (record: { publishedSnapshot: Prisma.JsonValue | null; content: Prisma.JsonValue; status: string }) => {
  if (record.publishedSnapshot) {
    const parsed = parseAboutContent({ ...(record.publishedSnapshot as object), version: 1 });
    return { content: parsed.content, status: "PUBLISHED" as const };
  }
  return record.status === "PUBLISHED" ? { content: parseRichText(record.content), status: "PUBLISHED" as const } : null;
};
const getAboutContent = async (): Promise<AboutContent> => {
  await io();
  const record = await getDatabase().aboutPage.findUnique({ where: { id: "about" } });
  return record ? { content: parseRichText(record.content), version: record.version, status: record.status, published: aboutPublication(record) } : { content: EMPTY_DOCUMENT, version: 0, status: "DRAFT" };
};
const saveAboutContent = async (input: AboutContent): Promise<AboutContent> => {
  await assertAboutAdmin();
  try {
    const saved = await getDatabase().$transaction(async (transaction) => {
      const previous = await transaction.aboutPage.findUnique({ where: { id: "about" } });
      const published = input.status === "PUBLISHED" ? { content: input.content, status: "PUBLISHED" as const } : previous && aboutPublication(previous);
      const publishedSnapshot = published ? published as Prisma.InputJsonValue : Prisma.DbNull;
      const mediaIds = [...richTextMediaIds(input.content), ...(published ? richTextMediaIds(published.content) : [])];
      if (input.version === 0) {
        const created = await transaction.aboutPage.create({ data: { id: "about", content: input.content, status: input.status, publishedSnapshot } });
        await replaceMediaUsages(transaction, "about", "about", mediaIds);
        return created;
      }
      const result = await transaction.aboutPage.updateMany({ where: { id: "about", version: input.version }, data: { content: input.content, status: input.status, publishedSnapshot, version: { increment: 1 } } });
      if (result.count !== 1) throw new AboutError("Konten sudah berubah. Muat ulang editor sebelum menyimpan.", 409);
      await replaceMediaUsages(transaction, "about", "about", mediaIds);
      return transaction.aboutPage.findUniqueOrThrow({ where: { id: "about" } });
    });
    return { content: parseRichText(saved.content), version: saved.version, status: saved.status, published: aboutPublication(saved) };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new AboutError("Konten sudah dibuat. Muat ulang editor.", 409);
    throw error;
  }
};

export { assertAboutAdmin, getAboutContent, saveAboutContent };
