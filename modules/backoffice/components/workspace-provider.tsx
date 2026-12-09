import type { ReactNode } from "react";
import { getSiteSettings } from "@/modules/settings/server/site-settings";
import { SiteSettingsProvider } from "@/shared/site/site-settings-provider";
import { QueryProvider } from "@/shared/providers/query-provider";

const WorkspaceProvider = async ({ children }: { children: ReactNode }) => (
  <SiteSettingsProvider settings={await getSiteSettings()}><QueryProvider>{children}</QueryProvider></SiteSettingsProvider>
);

export { WorkspaceProvider };
