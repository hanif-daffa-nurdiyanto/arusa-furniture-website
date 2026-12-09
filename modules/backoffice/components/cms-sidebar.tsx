"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteNav } from "@/shared/site/localized-elements";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { usePathname } from "next/navigation";
import { ExternalLink, FileText, Home, Images, Info, Mail, Package, BookOpen, Settings, Users } from "lucide-react";
import { LogoutButton } from "@/modules/auth/client";
import { cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { useQuery } from "@tanstack/react-query";

type CmsCounts = { products: number; blog: number; media: number };
const pageLinks = [
  { href: "/cms/overview", label: "Ringkasan", icon: Home },
  { href: "/cms/landing-page", label: "Home", icon: Home },
  { href: "/cms/about", label: "Tentang Kami", icon: Info },
  { href: "/cms/contact", label: "Kontak", icon: Mail },
];
const collectionLinks = [
  { href: "/cms/products", label: "Produk", icon: Package, count: "products" as const },
  { href: "/cms/blog", label: "Artikel", icon: FileText, count: "blog" as const },
  { href: "/cms/lookbooks", label: "Lookbook", icon: BookOpen, count: null },
  { href: "/cms/media", label: "Media", icon: Images, count: "media" as const },
];

const CmsSidebar = ({ counts, isAdmin }: { counts: CmsCounts; isAdmin: boolean }) => {
  const pathname = usePathname();
  const { settings } = useSiteSettings();
  const summary = useQuery({
    queryKey: ["cms", "counts"],
    initialData: counts,
    queryFn: async ({ signal }): Promise<CmsCounts> => {
      const response = await fetch("/api/cms/summary", { signal, cache: "no-store" });
      if (!response.ok) throw new Error("Ringkasan belum dapat dimuat.");
      return response.json();
    },
    retry: false,
  });
  const navigationClass = (href: string) => `flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors ${pathname === href || pathname.startsWith(`${href}/`) ? "bg-secondary text-foreground" : "text-muted hover:bg-accent"}`;
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="arusa-cms-sidebar flex w-full shrink-0 flex-col border-b border-border bg-cms-ink p-5 text-white lg:sticky lg:top-0 lg:h-svh lg:w-60 lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div className="mb-8"><p className="font-arusa-display text-3xl tracking-tight"><Link href="/cms">{settings.name} <span className="text-primary"><SiteText text={"CMS"} /></span></Link></p><p className="mt-1 text-xs text-muted"><SiteText text={"Content workspace"} /></p></div>
      <SiteNav className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible" aria-label="CMS">
        <div className="mb-2 hidden px-3 text-xs font-semibold text-muted uppercase lg:block"><SiteText text={"Pages"} /></div>
        {pageLinks.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={navigationClass(href)} aria-current={active(href) ? "page" : undefined}><Icon size={17} /><SiteText text={label} /></Link>)}
        <div className="mt-5 mb-2 hidden px-3 text-xs font-semibold text-muted uppercase lg:block"><SiteText text={"Collections"} /></div>
        {collectionLinks.map(({ href, label, icon: Icon, count }) => <Link key={href} href={href} className={navigationClass(href)} aria-current={active(href) ? "page" : undefined}><Icon size={17} /><span><SiteText text={label} /></span><span className="ml-auto text-xs opacity-60">{count && summary.data[count]}</span></Link>)}
        {isAdmin && <><div className="mt-5 mb-2 hidden px-3 text-xs font-semibold text-muted uppercase lg:block"><SiteText text={"Administration"} /></div>
          <Link href="/cms/site" className={navigationClass("/cms/site")} aria-current={active("/cms/site") ? "page" : undefined}><Settings size={17} /><SiteText text="Identitas, menu & footer" /></Link>
          <Link href="/cms/users" className={navigationClass("/cms/users")} aria-current={active("/cms/users") ? "page" : undefined}><Users size={17} /><SiteText text={"Pengguna"} /></Link>
          <Link href="/cms/settings" className={navigationClass("/cms/settings")} aria-current={active("/cms/settings") ? "page" : undefined}><Settings size={17} /><SiteText text={"Pengaturan"} /></Link>
        </>}
      </SiteNav>
      <div className="mt-auto hidden space-y-2 border-t border-border pt-5 lg:block">
        <Link href="/" target="_blank" rel="noopener noreferrer" className={`${cmsButtonClass("ghost")} w-full justify-start`}><ExternalLink size={16} /><SiteText text={"Lihat situs"} /></Link>
        <LogoutButton />
      </div>
    </aside>
  );
};

export { CmsSidebar };
