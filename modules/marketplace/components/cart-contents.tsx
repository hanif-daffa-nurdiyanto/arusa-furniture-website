"use client";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { Minus, Plus, Trash2 } from "lucide-react";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { SiteText } from "@/shared/site/site-text";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { formatPrice, discountedPrice } from "../lib/pricing";
import { ProductPrice } from "./product-price";
import { useCart } from "./cart-provider";
const CartContents = ({ showSubtotal = true }: { showSubtotal?: boolean }) => {
  const cart = useCart(); const { settings } = useSiteSettings();
  return <div className="space-y-5">
    {cart.loading && <p role="status" className="text-sm text-muted"><SiteText text="Memperbarui keranjang…" /></p>}
    {cart.error && <div role="alert" className="flex items-center gap-3 text-sm text-destructive"><SiteText text="Keranjang gagal dimuat. Coba kembali." /><CmsButton variant="ghost" onClick={cart.refresh}><SiteText text="Coba kembali" /></CmsButton></div>}
    {cart.entries.length === 0 && <p className="py-8 text-center text-muted"><SiteText text="Keranjang masih kosong." /></p>}
    {cart.entries.map((entry) => {
      const line = cart.lines.find((item) => item.slug === entry.slug);
      const ready = !!line && line.price !== null;
      return <div key={entry.slug} className="flex flex-wrap items-start gap-4 border-b border-border pb-5">
        {line?.image && <Image src={`/api/products/${line.slug}/images/${line.image.id}`} alt={line.image.alt} width={96} height={96} unoptimized className="size-24 object-cover sm:size-28" />}
        <div className="min-w-0 flex-1 space-y-2">{line ? <Link href={`/products/${line.slug}`} onClick={() => cart.setOpen(false)} className="font-medium">{line.name}</Link> : <p className="break-all text-sm">{entry.slug}</p>}
          {line && <ProductPrice price={line.price} discount={line.discount} />}
          {!ready && !cart.loading && !cart.error && <p className="text-sm text-destructive"><SiteText text="Produk tidak tersedia. Hapus dari keranjang untuk melanjutkan." /></p>}
          <div className="inline-flex items-center border border-input"><CmsButton variant="ghost" icon aria-label="Kurangi jumlah" disabled={!ready || cart.loading || entry.quantity <= 1} onClick={() => cart.quantity(entry.slug, entry.quantity - 1)}><Minus size={15} /></CmsButton><span className="min-w-9 text-center text-sm tabular-nums">{entry.quantity}</span><CmsButton variant="ghost" icon aria-label="Tambah jumlah" disabled={!ready || cart.loading || entry.quantity >= 99} onClick={() => cart.quantity(entry.slug, entry.quantity + 1)}><Plus size={15} /></CmsButton></div>
          {ready && <p className="text-sm font-medium">{formatPrice(discountedPrice(line.price!, line.discount, settings.currency) * entry.quantity, settings.language, settings.currency)}</p>}
        </div>
        <CmsButton variant="ghost" icon aria-label="Hapus dari keranjang" title="Hapus dari keranjang" onClick={() => cart.remove(entry.slug)}><Trash2 size={16} /></CmsButton>
      </div>;
    })}
    {showSubtotal && cart.entries.length > 0 && <div className="flex justify-between gap-4 font-semibold"><SiteText text="Subtotal" /><span>{formatPrice(cart.total, settings.language, settings.currency)}</span></div>}
  </div>;
};
export { CartContents };
