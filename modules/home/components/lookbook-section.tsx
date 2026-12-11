import Link from "next/link";
import { MotionCard } from "./landing-motion";
import { ContentImage } from "@/shared/ui/content-image";
import type { ProductCardData } from "@/modules/catalog";
import type { LookbookDto } from "@/modules/content";
import type { SectionProps, BrandContent } from "../types";
import { ContentAction } from "./content-action";
import { ProductCard } from "@/modules/catalog";
import { ArusaHeading, ArusaParagraph } from "@/shared/ui";

const whiteLink = "text-arusa-label uppercase underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white";

const LookbookSection = ({ section, book, products, brand }: SectionProps<"lookbook"> & { book: LookbookDto; products: ProductCardData[]; brand?: BrandContent }) => (
  <section id={section.id} aria-labelledby="lookbook:title" className="bg-arusa-slate text-arusa-white">
    <div className="grid border-b border-arusa-oyster/40 md:min-h-192.25 md:grid-cols-[62px_minmax(0,756fr)_minmax(0,622fr)]">
      <div aria-hidden="true" className="hidden items-center justify-center border-r border-arusa-oyster/40 text-arusa-label uppercase [writing-mode:vertical-rl] md:flex">Lookbook</div>
      <div className="flex flex-col items-center justify-between gap-12 px-4 py-12 text-center md:border-r md:border-arusa-oyster/40 md:px-12 md:pb-42.5">
        <ArusaHeading id="lookbook:title"><Link href={`/lookbooks/${book.slug}`}>{book.title}</Link></ArusaHeading>
        <ArusaParagraph className="max-w-103.5">{book.description}</ArusaParagraph>
      </div>
      <div className="min-w-0">
        <div className="flex justify-between border-b border-arusa-oyster/40 px-5 py-2 text-arusa-label uppercase"><span>Item</span><span>Description</span></div>
        <div className="p-4 md:p-10">
          <div className="relative mx-auto h-105.5 max-w-135.5 overflow-hidden bg-[#f6f6f4]">
            <Link href={`/lookbooks/${book.slug}`} aria-label={book.title} className="absolute inset-0 z-10" />
            <ContentImage image={book.image} sizes="(min-width: 768px) 40vw, 90vw" className="object-contain md:object-cover" />
          </div>
          <div className="mt-2.5 flex justify-between gap-4">
            <Link href={`/lookbooks/${book.slug}`} className={whiteLink}>See lookbook</Link>
            <ContentAction action={section.data.cta} brand={brand} plain className={whiteLink} />
          </div>
        </div>
        <dl className="text-arusa-label uppercase">
          {book.metadata.map((item) => (
            <div key={item.label} className="flex flex-wrap justify-between gap-2 border-t border-arusa-oyster/40 px-5 py-2">
              <dt>{item.label}:</dt><dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
    <div id={`${section.id}:products`} className="scroll-mt-6">
      <div className="border-b border-arusa-oyster/40 px-4 py-6 text-center"><ArusaHeading size="small">Collection</ArusaHeading></div>
      {products.length === 0 && <p className="px-4 py-8 text-center">No pieces in this collection yet.</p>}
      <div className="grid grid-cols-2 gap-4 px-2 py-6 md:grid-cols-4 md:gap-x-7.5 md:gap-y-10 md:px-3.75">
        {products.map((product) => <MotionCard key={product.id}><ProductCard product={product} anchorId={`${section.id}:product:${product.id}`} /></MotionCard>)}
      </div>
      <div className="border-y border-arusa-oyster/40 py-6 text-center"><ContentAction action={section.data.cta} brand={brand} plain className={whiteLink} /></div>
    </div>
  </section>
);

export { LookbookSection };
