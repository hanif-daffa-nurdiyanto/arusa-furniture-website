"use client";

import Link from "next/link";
import { arusaActionStyles, type ArusaActionVariant } from "@/shared/ui/arusa-action-styles";
import { publicActionHref } from "@/shared/site/public-navigation";
import type { HomeSectionDto } from "@/modules/content";
import type { BrandContent } from "../types";

type ContentActionData = Extract<HomeSectionDto, { type: "hero" }>["data"]["cta"];
const ContentAction = ({ action, variant = "text", className = "", plain = false, onActivate }: { action: ContentActionData; brand?: BrandContent; variant?: ArusaActionVariant; className?: string; plain?: boolean; onActivate?: () => void }) => (
  <Link href={publicActionHref(action)} onClick={onActivate} className={`${plain ? "" : arusaActionStyles(variant)} ${className} hover:underline`}>{action.label}</Link>
);

export { ContentAction };
export type { ContentActionData };
