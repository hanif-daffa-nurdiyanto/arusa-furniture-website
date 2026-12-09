"use client";

import { useId, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { SiteText } from "@/shared/site/site-text";
import { CmsButton, cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { CartContents } from "./cart-contents";
import { useCart } from "./cart-provider";

const CartHeader = ({ className = "" }: { className?: string }) => {
  const cart = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    if (cart.enabled && cart.open && !element?.open) element?.showModal();
    if ((!cart.enabled || !cart.open) && element?.open) element.close();
  }, [cart.enabled, cart.open]);
  useLayoutEffect(() => { const element = dialog.current; return () => element?.close(); }, []);
  const triggerClass = `flex min-h-11 items-center gap-2 font-arusa-body text-arusa-label uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current ${className}`;
  const count = <><span>Bag</span><span className="flex size-5 items-center justify-center rounded-full border border-current text-[8px] leading-none tracking-normal">{cart.count}</span></>;
  const canCheckout = cart.entries.length > 0 && !cart.loading && !cart.error && cart.unavailable === 0;
  return <>
    {cart.enabled ? <button type="button" className={triggerClass} aria-label={`Open bag, ${cart.count} items`} aria-haspopup="dialog" aria-controls={id} onClick={() => { cart.setOpen(true); if (cart.entries.length > 0) cart.refresh(); }}>{count}</button> : <Link href="/cart" aria-label="Open bag" className={triggerClass}>{count}</Link>}
    <dialog ref={dialog} id={id} aria-labelledby={`${id}-title`} onClose={() => cart.setOpen(false)} className="public-theme fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-xl overflow-y-auto border-l border-border bg-background p-6 text-foreground backdrop:bg-arusa-stormy/50 sm:p-10">
      <div className="mb-10 flex items-center justify-between gap-4 border-b border-border pb-6"><h2 id={`${id}-title`} className="font-arusa-display text-4xl">Your bag</h2><CmsButton variant="ghost" icon aria-label="Tutup keranjang" onClick={() => cart.setOpen(false)}><X size={20} /></CmsButton></div>
      <CartContents />
      <div className="mt-8 flex flex-wrap justify-end gap-3"><Link href="/cart" onClick={() => cart.setOpen(false)} className={cmsButtonClass("outline")}><SiteText text="Lihat keranjang" /></Link>{canCheckout ? <Link href="/checkout" onClick={() => cart.setOpen(false)} className={cmsButtonClass()}><SiteText text="Checkout" /></Link> : <CmsButton disabled><SiteText text="Checkout" /></CmsButton>}</div>
    </dialog>
  </>;
};

export { CartHeader };
