"use client";
import { useId, useState } from "react";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { SiteText } from "@/shared/site/site-text";
import { SiteInput, SiteTextarea } from "@/shared/site/localized-elements";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { CmsButton, cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { useCart } from "./cart-provider";
import { CartContents } from "./cart-contents";
import { cartSnapshot, parseCart } from "../lib/cart-store";
import { formatPrice } from "../lib/pricing";
const SHIPPING = [{ id: "regular", label: "Reguler (dummy)", price: 15000 }, { id: "express", label: "Express (dummy)", price: 30000 }, { id: "pickup", label: "Ambil di tempat (dummy)", price: 0 }];
const MarketplaceUnavailable = () => <div className="public-panel space-y-4 p-8"><h1 className="text-2xl font-semibold"><SiteText text="Marketplace tidak aktif" /></h1><Link href="/products" className={cmsButtonClass("outline")}><SiteText text="Kembali ke katalog" /></Link></div>;
const CartPage = () => {
  const cart = useCart();
  const { settings } = useSiteSettings();
  if (!cart.enabled) return <MarketplaceUnavailable />;
  const canCheckout = cart.entries.length > 0 && !cart.loading && !cart.error && cart.unavailable === 0;
  return <section className="space-y-12"><header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / Bag</p><h1 className="arusa-page-title">Your bag</h1><p className="arusa-page-description"><SiteText text="Pilihan Anda, untuk ruang yang terasa seperti rumah." /></p></header><div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)] lg:gap-20"><div className="border-t border-border pt-8"><CartContents showSubtotal={false} /><Link href="/products" className={`${cmsButtonClass("ghost")} mt-8`}><ArrowLeft size={16} /><SiteText text="Lanjut belanja" /></Link></div><aside className="space-y-6 border-y border-border py-8 lg:sticky lg:top-8"><h2 className="font-arusa-display text-3xl">Order summary</h2><div className="flex justify-between text-sm"><SiteText text="Subtotal" /><span>{formatPrice(cart.total, settings.language, settings.currency)}</span></div><p className="text-sm leading-7 text-muted"><SiteText text="Biaya pengiriman dihitung saat checkout." /></p>{canCheckout ? <Link href="/checkout" className={`${cmsButtonClass()} w-full`}><SiteText text="Lanjut ke checkout" /></Link> : <CmsButton disabled className="w-full"><SiteText text="Lanjut ke checkout" /></CmsButton>}</aside></div></section>;
};
const CheckoutPage = () => {
  const cart = useCart(); const { settings } = useSiteSettings(); const id = useId();
  const [shipping, setShipping] = useState(SHIPPING[0].id);
  const [pending, setPending] = useState(false); const [error, setError] = useState(""); const [complete, setComplete] = useState(false);
  const delivery = SHIPPING.find((item) => item.id === shipping)!;
  if (!cart.enabled) return <MarketplaceUnavailable />;
  if (complete) return <section className="public-panel mx-auto max-w-2xl space-y-5 p-8 text-center"><CheckCircle className="mx-auto text-primary" size={40} /><h1 className="text-2xl font-semibold"><SiteText text="Simulasi checkout selesai" /></h1><p className="text-muted"><SiteText text="Tidak ada pesanan atau pembayaran yang diproses. Alamat tidak dikirim atau disimpan di server." /></p><Link href="/products" className={cmsButtonClass()}><SiteText text="Kembali ke katalog" /></Link></section>;
  if (cart.entries.length === 0) return <section className="public-panel mx-auto max-w-2xl space-y-5 p-8"><h1 className="text-2xl font-semibold"><SiteText text="Keranjang masih kosong." /></h1><Link href="/products" className={cmsButtonClass()}><SiteText text="Lanjut belanja" /></Link></section>;
  const canCheckout = !cart.loading && !cart.error && cart.unavailable === 0;
  return <div className="space-y-10"><header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / Checkout</p><h1 className="arusa-page-title">The finishing<br /><em>details.</em></h1></header><p className="border-y border-border py-4 text-sm leading-7 text-muted"><SiteText text="Checkout masih simulasi dengan pilihan pengiriman dummy. Tidak ada pembayaran atau pesanan yang diproses." /></p>
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-20"><form className="space-y-8 border-t border-border pt-8" onSubmit={async (event) => {
      event.preventDefault(); if (!canCheckout || pending) return; setPending(true); setError("");
      try {
        const response = await fetch(`/api/marketplace/products?${new URLSearchParams({ slugs: cart.entries.map((item) => item.slug).join(",") })}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error();
        const fresh = await response.json();
        const unchanged = fresh.enabled && fresh.currency === settings.currency && fresh.items.length === cart.entries.length && cart.lines.every((line) => fresh.items.some((item: { slug: string; price: number | null; discount: number }) => item.slug === line.slug && item.price !== null && item.price === line.price && item.discount === line.discount));
        if (!unchanged || JSON.stringify(parseCart(cartSnapshot())) !== JSON.stringify(cart.entries)) { cart.refresh(); setError("Harga atau ketersediaan berubah. Periksa kembali keranjang."); return; }
        cart.clear(); setComplete(true);
      } catch { setError("Simulasi gagal. Periksa koneksi dan coba kembali."); } finally { setPending(false); }
    }}>
      <h2 className="font-arusa-display text-3xl"><SiteText text="Alamat pengiriman" /></h2>
      <fieldset disabled={pending} className="space-y-5">
        {[{ key: "recipient", label: "Nama penerima", max: 100, auto: "shipping name" }, { key: "phone", label: "Nomor telepon", max: 40, auto: "shipping tel" }, { key: "city", label: "Kota", max: 100, auto: "shipping address-level2" }, { key: "postal", label: "Kode pos", max: 10, auto: "shipping postal-code" }].map((field) => <div key={field.key}><label htmlFor={`${id}-${field.key}`} className="mb-2 block text-sm font-medium"><SiteText text={field.label} /> *</label><SiteInput id={`${id}-${field.key}`} required maxLength={field.max} autoComplete={field.auto} type={field.key === "phone" ? "tel" : "text"} /></div>)}
        <div><label htmlFor={`${id}-address`} className="mb-2 block text-sm font-medium"><SiteText text="Alamat lengkap" /> *</label><SiteTextarea id={`${id}-address`} required maxLength={1000} rows={4} autoComplete="shipping street-address" /></div>
        <fieldset className="space-y-3"><legend className="mb-3 text-sm font-medium"><SiteText text="Pengiriman" /></legend>{SHIPPING.map((item) => <label key={item.id} className="flex items-center gap-3 border-b border-border py-4 text-sm"><input type="radio" name={`${id}-shipping`} value={item.id} checked={shipping === item.id} onChange={() => setShipping(item.id)} className="marketplace-radio" /><span className="flex-1"><SiteText text={item.label} /></span><span>{formatPrice(item.price, settings.language, settings.currency)}</span></label>)}</fieldset>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive"><SiteText text={error} /></p>}
      <CmsButton type="submit" disabled={!canCheckout || pending} className="w-full"><SiteText text={pending ? "Memproses…" : "Simulasikan checkout"} /></CmsButton>
    </form>
    <aside className="space-y-8 border-t border-border pt-8 lg:sticky lg:top-8"><h2 className="font-arusa-display text-3xl"><SiteText text="Ringkasan belanja" /></h2><CartContents /><div className="flex justify-between text-sm"><SiteText text="Pengiriman" /><span>{formatPrice(delivery.price, settings.language, settings.currency)}</span></div><div className="flex justify-between border-t border-border pt-5 text-lg font-semibold"><SiteText text="Total" /><span>{formatPrice(cart.total + delivery.price, settings.language, settings.currency)}</span></div></aside></div>
  </div>;
};
export { CartPage, CheckoutPage };
