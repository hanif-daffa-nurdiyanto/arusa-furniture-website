import type { ReactNode } from "react";
import { getHomeContent } from "@/modules/home/server/home-content";
import { starterContent } from "@/modules/home/data/starter-content";
import { HomeHeader } from "@/modules/home/components/home-header";
import { HomeFooter } from "@/modules/home/components/home-footer";

const PublicLayout = async ({ children }: { children: ReactNode }) => {
  const state = await getHomeContent();
  const content = state.status === "unavailable" ? starterContent : state.content;
  const homeId = content.home.sections[0].id;
  return (
    <div className="public-theme flex min-h-dvh flex-col bg-background text-foreground">
      <a href="#main-content" className="sr-only z-50 focus:not-sr-only focus:fixed focus:bg-surface focus:p-4">Skip to content</a>
      <HomeHeader site={content.site} homeId={homeId} variant="page" />
      <main id="main-content" className="mx-auto w-full max-w-360 flex-1 px-4 py-16 sm:px-8 lg:px-12 lg:py-24">{children}</main>
      <HomeFooter site={content.site} homeId={homeId} homeHref="/" topHref="#page-top" />
    </div>
  );
};

export { PublicLayout };
