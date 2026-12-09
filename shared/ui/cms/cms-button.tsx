import { SiteButton } from "@/shared/site/localized-elements";
import type { ComponentProps } from "react";

type CmsButtonVariant = "primary" | "outline" | "ghost" | "destructive";
const cmsButtonClass = (variant: CmsButtonVariant = "primary", icon = false) => `cms-button cms-button-${variant}${icon ? " cms-button-icon" : ""}`;
const CmsButton = ({ variant = "primary", icon = false, className = "", type = "button", ...props }: ComponentProps<"button"> & { variant?: CmsButtonVariant; icon?: boolean }) => (
  <SiteButton type={type} className={`${cmsButtonClass(variant, icon)} ${className}`} {...props} />
);

export { CmsButton, cmsButtonClass };
