import type { ProductDto } from "@/modules/content";
import type { ProductCardData } from "@/modules/catalog";
const toProductCard = (product: ProductDto, locale: string): ProductCardData => {
  const price = product.price;
  const format = price.kind === "money" && new Intl.NumberFormat(locale, { style: "currency", currency: price.currency });
  const priceLabel = format && price.kind === "money" ? format.format(price.amountMinor / 10 ** (format.resolvedOptions().maximumFractionDigits ?? 2)) : price.kind === "display" ? price.label : "";
  return { id: product.id, href: /^[0-9a-f-]{36}$/i.test(product.id) ? `/products/${product.slug}` : "/products", name: product.name, priceLabel, image: product.image };
};
const selectProducts = (ids: string[], products: ProductDto[], locale: string) => ids.map((id) => {
  const product = products.find((item) => item.id === id);
  if (!product) throw new Error("Published product reference is incomplete.");
  return toProductCard(product, locale);
});
export { toProductCard, selectProducts };
