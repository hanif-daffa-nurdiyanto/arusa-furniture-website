"use client";
import { useId, useRef } from "react";
import { ArusaButton, ArusaHeading, ArusaParagraph } from "@/shared/ui";
import { arusaActionStyles, type ArusaActionVariant } from "@/shared/ui/arusa-action-styles";
import type { HomeSectionDto } from "@/modules/content";
import type { BrandContent } from "../types";

type ContentActionData = Extract<HomeSectionDto, { type: "hero" }>["data"]["cta"];
const ContentAction = ({ action, brand, variant = "text", className = "", plain = false, onActivate }: { action: ContentActionData; brand?: BrandContent; variant?: ArusaActionVariant; className?: string; plain?: boolean; onActivate?: () => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  if (action.target.kind === "brand-story") return <><button type="button" className={`${plain ? "" : arusaActionStyles(variant)} ${className}`} onClick={() => { dialog.current?.showModal(); }}>{action.label}</button><dialog ref={dialog} aria-labelledby={titleId} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto border border-arusa-oyster bg-arusa-white p-6 text-left text-arusa-stormy backdrop:bg-arusa-stormy/60 sm:p-9"><div className="space-y-6"><ArusaHeading size="small" id={titleId}>{brand?.title}</ArusaHeading><ArusaParagraph>{brand?.description}</ArusaParagraph><ArusaButton variant="outline" onClick={() => dialog.current?.close()}>Close</ArusaButton></div></dialog></>;
  return <a href={action.target.kind === "section" ? `#${action.target.sectionId}` : action.target.url} onClick={onActivate} className={`${plain ? "" : arusaActionStyles(variant)} ${className} hover:underline`}>{action.label}</a>;
};
export { ContentAction };
export type { ContentActionData };
