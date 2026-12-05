import { MotionReveal } from "./landing-motion";
import { ContentImage } from "@/shared/ui/content-image";
import type { SectionProps } from "../types";
import { ContentHeading } from "./content-heading";
import { ContentAction } from "./content-action";
import type { CSSProperties } from "react";
import { ArusaHeading, ArusaParagraph } from "@/shared/ui";
import { introLayout, type IntroLayout } from "../data/intro-layout";

const collageStyle = (image: IntroLayout) => ({
  "--mobile-left": `${image.mobile.left / 375 * 100}%`,
  "--desktop-left": `${image.desktop.left / 1440 * 100}%`,
  "--mobile-top": `${image.mobile.top}px`,
  "--desktop-top": `${image.desktop.top}px`,
  "--mobile-width": `${image.mobile.width / 375 * 100}%`,
  "--desktop-width": `${image.desktop.width / 1440 * 100}%`,
  "--mobile-ratio": `${image.mobile.width} / ${image.mobile.height}`,
  "--desktop-ratio": `${image.desktop.width} / ${image.desktop.height}`,
} as CSSProperties);

const BrandIntro = ({ section }: SectionProps<"intro">) => (
  <section id={section.id} aria-labelledby="intro:title" className="relative isolate h-183.75 overflow-hidden md:h-271">
    {introLayout.map((image, index) => (
      <MotionReveal key={image.id} delay={index * 0.06} distance={16} style={collageStyle(image)} className="absolute top-(--mobile-top) left-(--mobile-left) aspect-(--mobile-ratio) w-(--mobile-width) md:top-(--desktop-top) md:left-(--desktop-left) md:aspect-(--desktop-ratio) md:w-(--desktop-width)">
        <ContentImage image={section.data.images[image.id]} sizes="(min-width: 768px) 30vw, 45vw" className="object-cover" />
      </MotionReveal>
    ))}
    <div className="absolute inset-x-4 top-50 z-10 mx-auto flex max-w-137 flex-col items-center gap-6 text-center md:top-80.75">
      <MotionReveal className="flex flex-col items-center gap-9" delay={0.08}>
        <ArusaHeading id="intro:title"><ContentHeading parts={section.data.heading} /></ArusaHeading>
        <ArusaParagraph className="max-w-126.5">{section.data.description}</ArusaParagraph>
      </MotionReveal>
      <ContentAction action={section.data.cta} variant="outline" brand={{ title: section.data.heading.map((part) => part.text).join(""), description: section.data.description }} />
    </div>
  </section>
);

export { BrandIntro };
