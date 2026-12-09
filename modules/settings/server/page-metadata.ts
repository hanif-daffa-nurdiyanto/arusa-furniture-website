import "server-only";

import { getSiteSettings } from "./site-settings";

const localizedPageMetadata = (indonesian: string, english: string) => async () => {
  const settings = await getSiteSettings();
  return { title: settings.language === "en" ? english : indonesian };
};

export { localizedPageMetadata };
