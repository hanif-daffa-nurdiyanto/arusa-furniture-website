import { ContentImage } from "@/shared/ui/content-image";
import type { SectionProps } from "../types";
import { ContentHeading } from "./content-heading";
import { ArusaHeading, ArusaParagraph } from "@/shared/ui";

const DetailSection = ({ section }: SectionProps<"details">) => (
  <section id={section.id} aria-labelledby="details:title" className="overflow-hidden">
    <div className="md:grid md:grid-cols-[60px_minmax(0,1fr)]">
      <div aria-hidden="true" className="hidden items-center justify-center border-r border-arusa-oyster text-arusa-label uppercase [writing-mode:vertical-rl] md:flex">Details</div>
      <div className="mx-auto flex max-w-145.25 flex-col items-center gap-9 px-4 py-24 text-center md:pt-41.25 md:pb-23.5">
        <ArusaHeading id="details:title"><ContentHeading parts={section.data.heading} /></ArusaHeading>
        <p className="text-arusa-label uppercase">{section.data.eyebrow}</p>
        <ArusaParagraph className="max-w-126.5">{section.data.description}</ArusaParagraph>
      </div>
    </div>
    <div className="border-t border-arusa-oyster md:grid md:grid-cols-[60px_minmax(0,1fr)]">
      <div aria-hidden="true" className="hidden border-r border-arusa-oyster md:block" />
      <div className="grid gap-2 md:grid-cols-[minmax(0,972fr)_minmax(0,349fr)] md:gap-8 md:px-4 md:py-3">
        <div className="relative aspect-375/261 overflow-hidden md:aspect-972/677">
          <ContentImage image={section.data.images.main} sizes="(min-width: 768px) 70vw, 100vw" className="object-cover" />
        </div>
        <div className="grid grid-cols-2 gap-2 px-2 md:grid-cols-1 md:grid-rows-[260fr_385fr] md:gap-8 md:px-0">
          <div className="relative h-51 overflow-hidden md:h-auto">
            <ContentImage image={section.data.images.secondaryTop} sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
          </div>
          <div className="relative h-51 overflow-hidden md:h-auto">
            <ContentImage image={section.data.images.secondaryBottom} sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
          </div>
        </div>
      </div>
    </div>
    <div className="relative mt-2 h-166.25 overflow-hidden md:mt-0">
      <ContentImage image={section.data.images.panorama} sizes="100vw" className="object-cover" />
      {section.data.images.inset && <div className="absolute top-[8.27%] left-[36.46%] hidden aspect-392/502 w-[27.22%] overflow-hidden md:block">
        <ContentImage image={section.data.images.inset} sizes="28vw" className="object-cover" />
      </div>}
    </div>
  </section>
);

export { DetailSection };
