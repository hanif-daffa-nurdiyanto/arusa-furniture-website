"use client";

import { formatCmsDate } from "@/shared/ui/cms/format-cms-date";
import { useSiteSettings } from "./site-settings-provider";

const SiteDate = ({ value }: { value: string }) => {
  const { settings } = useSiteSettings();
  return formatCmsDate(value, settings.language);
};

export { SiteDate };
