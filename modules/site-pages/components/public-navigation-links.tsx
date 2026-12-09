import { publicNavigation } from "@/shared/site/public-navigation";
import { SiteText } from "@/shared/site/site-text";
import { SiteNav } from "@/shared/site/localized-elements";
import { SiteLink as Link } from "@/shared/site/localized-link";

const links = publicNavigation;

const PublicNavigationLinks = ({ pathname = "" }: { pathname?: string }) => (
  <SiteNav aria-label="Navigasi utama" className="flex max-w-full items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
    {links.map(({ href, label }) => {
      const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}
        className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-secondary text-foreground" : "text-muted hover:bg-accent hover:text-foreground"}`}><SiteText text={label} /></Link>;
    })}
  </SiteNav>
);

export { PublicNavigationLinks };
