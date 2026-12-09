"use client";

import { useSiteSettings } from "./site-settings-provider";
import { translate } from "./translate";

const SiteText = ({ text }: { text: string | undefined }) => {
  const { settings } = useSiteSettings();
  return translate(text, settings.language);
};

export { SiteText };
