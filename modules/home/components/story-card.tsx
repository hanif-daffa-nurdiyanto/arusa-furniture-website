"use client";

import { ContentImage } from "@/shared/ui/content-image";
import { useId, useRef } from "react";
import { ArusaButton, ArusaHeading, ArusaParagraph } from "@/shared/ui";
import type { StoryDto } from "@/modules/content";

type StoryCardProps = { story: StoryDto; featured?: boolean };

const StoryCard = ({ story, featured = false }: StoryCardProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <article className={featured ? "grid items-center gap-9 md:grid-cols-2 md:gap-12" : "space-y-6"}>
      <div className={`relative overflow-hidden ${featured ? "aspect-343/289 md:col-start-2 md:row-start-1 md:aspect-664/561" : "aspect-343/289 md:aspect-454/383"}`}>
        <ContentImage image={story.image} sizes={featured ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 33vw, 100vw"} />
      </div>
      <div className={`space-y-6 ${featured ? "mx-auto max-w-126.5 md:col-start-1 md:row-start-1" : ""}`}>
        <ArusaHeading as="h3" size="small">{story.title}</ArusaHeading>
        <ArusaParagraph>{story.excerpt}</ArusaParagraph>
        <ArusaButton variant="text" onClick={() => dialogRef.current?.showModal()}>Read story</ArusaButton>
      </div>
      <dialog ref={dialogRef} aria-labelledby={titleId} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto border border-arusa-oyster bg-arusa-white p-6 text-arusa-stormy backdrop:bg-arusa-stormy/60 sm:p-9">
        <div className="space-y-6">
          <ArusaHeading as="h2" size="small" id={titleId}>{story.title}</ArusaHeading>
          {story.body.map((paragraph, index) => <ArusaParagraph key={index}>{paragraph}</ArusaParagraph>)}
          <ArusaButton variant="outline" onClick={() => dialogRef.current?.close()}>Close</ArusaButton>
        </div>
      </dialog>
    </article>
  );
};

export { StoryCard };
