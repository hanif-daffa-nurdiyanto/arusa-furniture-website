import Link from "next/link";
import { ContentImage } from "@/shared/ui/content-image";
import type { HomeContent, BrandContent } from "../types";
import { ContentAction } from "./content-action";
const HomeFooter = ({ site, homeId, brand, homeHref, topHref }: { site: HomeContent["site"]; homeId: string; brand?: BrandContent; homeHref?: string; topHref?: string }) => (
  <footer className="mt-0 space-y-16 overflow-hidden bg-arusa-slate px-4 pt-12 pb-9 text-arusa-white md:px-[3.82%]">
    <div className="grid grid-cols-2 gap-9 md:max-w-2xl">{site.footerGroups.map((group, index) => <nav key={index} aria-label={group.title} className="space-y-6"><h2 className="text-arusa-label uppercase">{group.title}</h2><ul className="space-y-4 text-arusa-label uppercase">{group.links.map((action, position) => <li key={position}><ContentAction action={action} brand={brand} plain className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white" /></li>)}</ul></nav>)}</div>
    <Link href={homeHref ?? `#${homeId}`} aria-label={`${site.name} home`} className="relative block w-full max-w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white" style={{ aspectRatio: `${site.logos.footer.desktop.width} / ${site.logos.footer.desktop.height}` }}><ContentImage image={site.logos.footer} sizes="100vw" fit="contain" /></Link>
    <div className="flex flex-wrap justify-between gap-4 border-t border-arusa-oyster/40 pt-6 text-arusa-label uppercase"><p>{site.name}</p><a href={topHref ?? `#${homeId}`} className="underline-offset-4 hover:underline">Back to top</a></div>
  </footer>
);
export { HomeFooter };
