import Link from "next/link";
import { ContentImage } from "@/shared/ui/content-image";
import type { ProductCardData } from "@/modules/catalog";
import type { SectionProps } from "../types";
import { ProductDialog } from "./product-dialog";
import { ArusaHeading, ArusaParagraph } from "@/shared/ui";

const ProductHighlight = ({ section, product, description }: SectionProps<"product-highlight"> & { product: ProductCardData; description: string }) => (
  <section id={section.id} aria-labelledby="highlight:title" className="grid bg-arusa-slate text-arusa-white md:mt-5.5 md:min-h-167.5 md:grid-cols-2">
    <div className="mx-auto flex w-full max-w-109.25 flex-col justify-center gap-12 px-4 py-12">
      <ArusaHeading size="small" id="highlight:title">{section.data.title}</ArusaHeading>
      <div className="space-y-6">
        <ArusaParagraph>{section.data.description}</ArusaParagraph>
        <ProductDialog product={product} description={description} />
      </div>
    </div>
    <div className="relative order-first mx-4 mt-4 aspect-720/670 md:order-last md:m-0 md:aspect-auto md:min-h-167.5">
      <Link href={product.href ?? "/products"} aria-label={product.name} className="absolute inset-0 z-10" />
      <ContentImage image={product.image} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
    </div>
  </section>
);

export { ProductHighlight };
