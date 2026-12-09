import type { ReactNode } from "react";
import { getSiteSettings } from "@/modules/settings/server/site-settings";
import { SiteSettingsProvider } from "@/shared/site/site-settings-provider";
import { QueryProvider } from "@/shared/providers/query-provider";
import { CartProvider } from "@/modules/marketplace/client";

const PublicProviders = async ({ children }: { children: ReactNode }) => (
  <SiteSettingsProvider settings={await getSiteSettings()}><QueryProvider><CartProvider>{children}</CartProvider></QueryProvider></SiteSettingsProvider>
);

export { PublicProviders };
