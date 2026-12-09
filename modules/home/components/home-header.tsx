"use client";

import Link from "next/link";
import { CartHeader } from "@/modules/marketplace/client";
import { publicActionHref, publicNavigation } from "@/shared/site/public-navigation";
import { useRef } from "react";
import { ContentImage } from "@/shared/ui/content-image";
import type { HomeContent, BrandContent } from "../types";

const HomeHeader = ({ site, homeId, variant = "hero" }: { site: HomeContent["site"]; homeId: string; brand?: BrandContent; variant?: "hero" | "page" }) => {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const configured = site.navigation.map((action) => ({ label: action.label, href: publicActionHref(action) }));
  const navigation = configured.length > 0 ? configured : publicNavigation;
  const links = navigation.some((item) => item.href === "/contact") ? navigation : [...navigation, { label: "Contact", href: "/contact" }];
  return (
    <header id={variant === "page" ? "page-top" : undefined} className={`${variant === "hero" ? "absolute inset-x-0 top-0" : "relative bg-arusa-stormy"} z-20 flex h-16 items-center justify-between px-2 font-arusa-body text-arusa-label text-arusa-white md:h-13 md:px-4`}>
      {links.length > 0 && <details ref={menuRef} onKeyDown={(event) => { if (event.key !== "Escape" || !menuRef.current || (event.target instanceof Element && event.target.closest("dialog"))) return; menuRef.current.open = false; menuRef.current.querySelector("summary")?.focus(); }}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-arusa-white [&::-webkit-details-marker]:hidden"><svg width="27" height="11" viewBox="0 0 27 11" fill="none" stroke="currentColor" aria-hidden="true"><path d="M0 1h27M0 10h27" /></svg><span>Shop</span></summary>
        <nav aria-label="Shop navigation" className="absolute left-2 top-full min-w-52 rounded-arusa-button bg-arusa-linen p-6 text-arusa-stormy shadow-lg md:left-4">{links.map((item, index) => <Link key={`${item.href}-${index}`} href={item.href} className="block py-2 text-left uppercase underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-stormy" onClick={() => { if (menuRef.current) menuRef.current.open = false; }}>{item.label}</Link>)}</nav>
      </details>}
      <Link href={variant === "hero" ? `#${homeId}` : "/"} aria-label={`${site.name} home`} className="absolute left-1/2 h-5 w-29.5 -translate-x-1/2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white"><ContentImage image={site.logos.header} sizes="118px" fit="contain" /></Link>
      <CartHeader className="ml-auto" />
    </header>
  );
};
export { HomeHeader };
