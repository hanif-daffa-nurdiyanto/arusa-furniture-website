import { ContentImage } from "@/shared/ui/content-image";
import type { ProductCardData } from "../types";

type ProductCardProps = { product: ProductCardData; variant?: "default" | "overlay"; unoptimized?: boolean; anchorId?: string };

const ProductCard = ({ product, variant = "default", unoptimized = false, anchorId }: ProductCardProps) => (
  <figure id={anchorId ?? `product-${product.id}`} className="min-w-0 scroll-mt-6">
    <div className={`relative w-full overflow-hidden ${variant === "overlay" ? "aspect-251/301" : "aspect-343/308 md:aspect-330/331"}`}>
      {product.href && <a href={product.href} aria-label={product.name} className="absolute inset-0 z-10 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-arusa-stormy" />}
      <ContentImage image={product.image} unoptimized={unoptimized} sizes={variant === "overlay" ? "20vw" : "(min-width: 768px) 25vw, 50vw"} className="object-cover" />
    </div>
    <figcaption className={`flex min-w-0 font-arusa-body text-arusa-label uppercase ${variant === "overlay" ? "mt-2.5 flex-row justify-between gap-2.5" : "mt-2 flex-col gap-6 md:mt-2.5 md:flex-row md:justify-between md:gap-2.5"}`}>
      <span className="wrap-break-word">{product.name}</span>
      <span className="shrink-0 whitespace-nowrap">{product.priceLabel}</span>
    </figcaption>
  </figure>
);

export { ProductCard };
