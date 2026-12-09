"use client";

import { useRouter } from "next/navigation";
import { useCart, ProductPrice } from "@/modules/marketplace/client";
import { SiteOutput } from "@/shared/site/localized-elements";
import { SiteText } from "@/shared/site/site-text";
import { useId, useState } from "react";
import { CreditCard, Minus, Plus, ShoppingCart } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import type { PublicProduct } from "../types";

const ProductPurchasePanel = ({ name, category, summary, slug, price, discount }: Pick<PublicProduct, "name" | "category" | "summary" | "slug" | "price" | "discount">) => {
  const id = useId();
  const cart = useCart(); const router = useRouter();
  const [notice, setNotice] = useState("");
  const add = (checkout = false) => {
    if (!cart.add(slug, quantity)) { setNotice("Keranjang penuh. Maksimal 50 produk berbeda."); return; }
    setNotice("");
    if (checkout) router.push("/checkout"); else cart.setOpen(true);
  };
  const [quantity, setQuantity] = useState(1);

  return (
    <aside className="min-w-0 space-y-8 py-3 lg:sticky lg:top-8 lg:px-8" aria-label="Informasi dan pembelian produk">
      <div className="space-y-4">
        <span className="text-arusa-label tracking-widest text-muted uppercase">{category}</span>
        <h1 className="font-arusa-display text-5xl leading-[0.95] tracking-[-0.04em] sm:text-6xl">{name}</h1>
        {summary && <p className="text-sm leading-7 text-muted">{summary}</p>}
      </div>
      <div className="border-t border-border pt-6">
        <p className="text-sm text-muted"><SiteText text={"Harga"} /></p>
        <div className="mt-2 text-xl"><ProductPrice price={price} discount={discount} /></div>
      </div>
      {cart.enabled && <>
      <div>
        <p id={`${id}-quantity`} className="mb-3 text-sm font-medium"><SiteText text={"Jumlah"} /></p>
        <div role="group" aria-labelledby={`${id}-quantity`} className="inline-flex items-center rounded-md border border-input bg-background">
          <CmsButton variant="ghost" icon aria-label="Kurangi jumlah" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={16} aria-hidden="true" /></CmsButton>
          <SiteOutput aria-live="polite" aria-label="Jumlah produk" className="min-w-12 px-2 text-center text-sm font-medium tabular-nums">{quantity}</SiteOutput>
          <CmsButton variant="ghost" icon aria-label="Tambah jumlah" disabled={quantity >= 99} onClick={() => setQuantity((value) => Math.min(99, value + 1))}><Plus size={16} aria-hidden="true" /></CmsButton>
        </div>
      </div>
      <div className="space-y-3">
        <CmsButton variant="outline" disabled={price === null} onClick={() => add()} className="w-full"><ShoppingCart size={17} aria-hidden="true" /><SiteText text={"Tambah ke keranjang"} /></CmsButton>
        <CmsButton disabled={price === null} onClick={() => add(true)} className="w-full"><CreditCard size={17} aria-hidden="true" /><SiteText text={"Checkout"} /></CmsButton>
        {notice && <p role="alert" className="text-sm text-destructive"><SiteText text={notice} /></p>}
      </div>
      </>}
    </aside>
  );
};

export { ProductPurchasePanel };
