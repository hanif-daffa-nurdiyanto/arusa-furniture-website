"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_SITE, siteThemeStyle, type SiteSettings } from "./site-config";

const SiteContext = createContext<{ settings: SiteSettings; update: (settings: SiteSettings) => void }>({ settings: DEFAULT_SITE, update: () => undefined });
const SiteSettingsProvider = ({ settings: initial, children }: { settings: SiteSettings; children: ReactNode }) => {
  const [updated, update] = useState<SiteSettings | null>(null);
  const settings = updated && updated.version >= initial.version ? updated : initial;
  useEffect(() => { document.documentElement.lang = settings.language; }, [settings.language]);
  return <SiteContext.Provider value={{ settings, update }}><div className="contents" style={siteThemeStyle()}>{children}</div></SiteContext.Provider>;
};
const useSiteSettings = () => useContext(SiteContext);

export { SiteSettingsProvider, useSiteSettings };
