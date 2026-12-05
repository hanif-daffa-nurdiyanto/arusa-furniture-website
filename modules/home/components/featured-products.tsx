import { MotionCard } from "./landing-motion";
import { ProductCard } from "@/modules/catalog";
import { ArusaHeading } from "@/shared/ui";
import type { ProductCardData } from "@/modules/catalog";
import type { SectionProps, BrandContent } from "../types";
import { ContentAction } from "./content-action";

const FeaturedProducts = ({ section, products, brand }: SectionProps<"featured-products"> & { products: ProductCardData[]; brand?: BrandContent }) => (
  <section id={section.id} aria-labelledby="collection:title" className="scroll-mt-6">
    <div className="border-y border-arusa-oyster px-4 py-5.75 text-center">
      <ArusaHeading as="h2" size="small" id="collection:title">{section.data.title}</ArusaHeading>
    </div>
    <div className="grid grid-cols-2 gap-4 px-2 py-6 md:grid-cols-4 md:gap-7.5 md:px-3.75">
      {products.map((product) => <MotionCard key={product.id}><ProductCard product={product} anchorId={`${section.id}:product:${product.id}`} /></MotionCard>)}
    </div>
    <div className="border-y border-arusa-oyster py-5.75 text-center">
      <ContentAction action={section.data.cta} brand={brand} />
    </div>
  </section>
);

export { FeaturedProducts };
