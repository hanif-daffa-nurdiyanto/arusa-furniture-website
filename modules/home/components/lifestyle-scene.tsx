import { ContentImage } from "@/shared/ui/content-image";
import { ProductCard } from "@/modules/catalog";
import type { ProductCardData } from "@/modules/catalog";
import type { SectionProps } from "../types";

const LifestyleScene = ({ section, products }: SectionProps<"lifestyle"> & { products: ProductCardData[] }) => (
  <section id={section.id} aria-label="Furniture in considered spaces" className="relative h-166 overflow-hidden md:h-auto md:aspect-1440/1081">
    <ContentImage image={section.data.image} sizes="100vw" className="object-cover" />
    <div className="absolute top-[11.56%] left-[7.36%] hidden w-[20.21%] bg-arusa-slate p-5 text-arusa-white md:block">
      <ProductCard product={products[0]} anchorId={`${section.id}:product:${products[0].id}`} variant="overlay" />
    </div>
    <div className="absolute top-[50.23%] left-[74.51%] hidden w-[20.21%] bg-arusa-slate p-5 text-arusa-white md:block">
      <ProductCard product={products[1]} anchorId={`${section.id}:product:${products[1].id}`} variant="overlay" />
    </div>
  </section>
);

export { LifestyleScene };
