import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { getDatabase } from "@/shared/lib/prisma";
import { DEFAULT_SITE, type SiteSettings } from "@/shared/site/site-config";

const getSiteSettings = async (): Promise<SiteSettings> => {
  "use cache";
  cacheTag("site-settings");
  cacheLife("hours");
  const record = await getDatabase().siteSettings.findUnique({ where: { id: "site" } });
  return record ? { name: record.name, language: record.language as SiteSettings["language"], theme: record.theme, blogShowIndex: record.blogShowIndex, marketplaceEnabled: record.marketplaceEnabled, currency: record.currency, version: record.version } : DEFAULT_SITE;
};

export { getSiteSettings };
