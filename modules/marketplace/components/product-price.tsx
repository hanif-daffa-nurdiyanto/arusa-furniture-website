"use client";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { SiteText } from "@/shared/site/site-text";
import { discountedPrice, formatPrice } from "../lib/pricing";
const ProductPrice = ({ price, discount = 0 }: { price: number | null; discount?: number }) => {
  const { settings } = useSiteSettings();
  if (!settings.marketplaceEnabled) return null;
  if (price === null) return <p className="text-sm text-muted"><SiteText text="Harga belum tersedia" /></p>;
  return <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-primary">{formatPrice(discountedPrice(price, discount, settings.currency), settings.language, settings.currency)}</span>{discount > 0 && <><del className="text-xs text-muted">{formatPrice(price, settings.language, settings.currency)}</del><span className="rounded bg-secondary px-2 py-1 text-xs text-primary">-{discount}%</span></>}</div>;
};
export { ProductPrice };
