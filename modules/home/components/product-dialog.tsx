"use client";
import { useId, useRef } from "react";
import type { ProductCardData } from "@/modules/catalog";
import { ProductCard } from "@/modules/catalog";
import { ArusaButton, ArusaHeading, ArusaParagraph } from "@/shared/ui";
const ProductDialog = ({ product, description }: { product: ProductCardData; description: string }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return <><button type="button" onClick={() => dialog.current?.showModal()} className="inline-block text-arusa-label uppercase underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-white">View product</button><dialog ref={dialog} aria-labelledby={titleId} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto border border-arusa-oyster bg-arusa-white p-6 text-arusa-stormy backdrop:bg-arusa-stormy/60 sm:p-9"><div className="space-y-6"><ArusaHeading size="small" id={titleId}>{product.name}</ArusaHeading><ProductCard product={product} anchorId={`${titleId}-product`} /><ArusaParagraph>{description}</ArusaParagraph><ArusaButton variant="outline" onClick={() => dialog.current?.close()}>Close</ArusaButton></div></dialog></>;
};
export { ProductDialog };
