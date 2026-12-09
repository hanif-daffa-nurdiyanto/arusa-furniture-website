type CartEntry = { slug: string; quantity: number };
const CART_KEY = "produck-cart-v1";
const listeners = new Set<() => void>();
let fallback: string | null = null;
const parseCart = (raw: string): CartEntry[] => {
  try {
    if (raw.length > 20_000) return [];
    const entries: unknown = JSON.parse(raw);
    if (!Array.isArray(entries)) return [];
    const seen = new Set<string>();
    return entries.slice(0, 50).flatMap((item) => {
      if (!item || typeof item.slug !== "string" || item.slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99 || seen.has(item.slug)) return [];
      seen.add(item.slug); return [{ slug: item.slug, quantity: item.quantity }];
    });
  } catch { return []; }
};
const cartSnapshot = () => {
  if (fallback !== null) return fallback;
  try { return localStorage.getItem(CART_KEY) || "[]"; } catch { return "[]"; }
};
const serverCartSnapshot = () => "[]";
const subscribeCart = (listener: () => void) => {
  listeners.add(listener);
  const changed = (event: StorageEvent) => { if (!event.key || event.key === CART_KEY) { fallback = null; listener(); } };
  window.addEventListener("storage", changed);
  return () => { listeners.delete(listener); window.removeEventListener("storage", changed); };
};
const writeCart = (entries: CartEntry[]) => {
  const raw = JSON.stringify(parseCart(JSON.stringify(entries)));
  fallback = raw;
  try { localStorage.setItem(CART_KEY, raw); fallback = null; } catch { /* Keep the cart in memory when browser storage is unavailable. */ }
  listeners.forEach((listener) => listener());
};
export { parseCart, cartSnapshot, serverCartSnapshot, subscribeCart, writeCart };
export type { CartEntry };
