"use client";

import { useRef } from "react";
import { ArusaButton, ArusaHeading, ArusaParagraph } from "@/shared/ui";

type BrandStoryDialogProps = { title: string; description: string };

const BrandStoryDialog = ({ title, description }: BrandStoryDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <ArusaButton variant="outline" onClick={() => dialogRef.current?.showModal()}>Read about us</ArusaButton>
      <dialog ref={dialogRef} aria-labelledby="brand-story-title" className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto border border-arusa-oyster bg-arusa-white p-6 text-left text-arusa-stormy backdrop:bg-arusa-stormy/60 sm:p-9">
        <div className="space-y-6">
          <ArusaHeading as="h2" size="small" id="brand-story-title">{title}</ArusaHeading>
          <ArusaParagraph>{description}</ArusaParagraph>
          <ArusaButton variant="outline" onClick={() => dialogRef.current?.close()}>Close</ArusaButton>
        </div>
      </dialog>
    </>
  );
};

export { BrandStoryDialog };
