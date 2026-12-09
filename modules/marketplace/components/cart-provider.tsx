"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { cartSnapshot, serverCartSnapshot, subscribeCart, parseCart, writeCart } from "../lib/cart-store";
import { discountedPrice } from "../lib/pricing";

type CartProduct = { slug: string; name: string; price: number | null; discount: number; image: { id: string; alt: string; name: string } | null };
type CartLine = CartProduct & { quantity: number };
type CartValue = { entries: { slug: string; quantity: number }[]; lines: CartLine[]; count: number; total: number; unavailable: number; loading: boolean; error: boolean; enabled: boolean; open: boolean; setOpen: (open: boolean) => void; add: (slug: string, quantity: number) => boolean; quantity: (slug: string, quantity: number) => void; remove: (slug: string) => void; clear: () => void; refresh: () => void };
const CartContext = createContext<CartValue | null>(null);
const CartProvider = ({ children }: { children: ReactNode }) => {
  const { settings } = useSiteSettings();
  const raw = useSyncExternalStore(subscribeCart, cartSnapshot, serverCartSnapshot);
  const entries = useMemo(() => parseCart(raw), [raw]);
  const [open, setOpen] = useState(false);
  const slugs = entries.map((item) => item.slug).sort().join(",");
  const query = useQuery<{ enabled: boolean; items: CartProduct[] }>({ queryKey: ["marketplace", "cart", slugs, settings.marketplaceEnabled, settings.currency], enabled: settings.marketplaceEnabled && entries.length > 0, staleTime: 0, refetchOnWindowFocus: true, retry: 1, queryFn: async ({ signal }) => {
    const response = await fetch(`/api/marketplace/products?${new URLSearchParams({ slugs })}`, { signal, cache: "no-store" });
    if (!response.ok) throw new Error("Keranjang gagal dimuat. Coba kembali.");
    return response.json();
  } });
  const lines = entries.flatMap((entry) => { const product = query.data?.items.find((item) => item.slug === entry.slug); return product ? [{ ...product, quantity: entry.quantity }] : []; });
  const enabled = settings.marketplaceEnabled && query.data?.enabled !== false;
  const value: CartValue = { entries, lines, enabled, open, setOpen, count: entries.reduce((total, item) => total + item.quantity, 0), total: Math.round(lines.reduce((total, item) => total + (item.price === null ? 0 : discountedPrice(item.price, item.discount, settings.currency) * item.quantity), 0) * 100) / 100, unavailable: entries.length - lines.filter((item) => item.price !== null).length, loading: entries.length > 0 && (query.isPending || query.isFetching), error: query.isError,
    add: (slug, amount) => {
      if (!enabled) return false;
      const current = parseCart(cartSnapshot());
      const existing = current.find((item) => item.slug === slug);
      if (!existing && current.length >= 50) return false;
      writeCart(existing ? current.map((item) => item.slug === slug ? { ...item, quantity: Math.min(99, item.quantity + amount) } : item) : [...current, { slug, quantity: Math.min(99, Math.max(1, amount)) }]); return true;
    },
    quantity: (slug, quantity) => { if (enabled) writeCart(parseCart(cartSnapshot()).map((item) => item.slug === slug ? { ...item, quantity: Math.min(99, Math.max(1, quantity)) } : item)); },
    remove: (slug) => writeCart(parseCart(cartSnapshot()).filter((item) => item.slug !== slug)), clear: () => writeCart([]), refresh: () => { void query.refetch(); },
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
const useCart = () => { const cart = useContext(CartContext); if (!cart) throw new Error("CartProvider is required"); return cart; };
export { CartProvider, useCart };
export type { CartLine };
