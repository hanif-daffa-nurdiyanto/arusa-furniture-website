import Link from "next/link";
import type { ProductCardData } from "@/modules/catalog";

const ProductDialog = ({ product }: { product: ProductCardData; description: string }) => (
  <Link href={product.href ?? "/products"} className="inline-block text-arusa-label uppercase underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white">View product</Link>
);

export { ProductDialog };
