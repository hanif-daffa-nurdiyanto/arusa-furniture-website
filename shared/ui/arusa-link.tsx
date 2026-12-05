import Link from "next/link";
import type { ComponentProps } from "react";
import { arusaActionStyles, type ArusaActionVariant } from "./arusa-action-styles";

type ArusaLinkProps = ComponentProps<typeof Link> & {
  variant?: ArusaActionVariant;
};

const ArusaLink = ({ variant = "text", className = "", ...props }: ArusaLinkProps) => (
  <Link {...props} className={`${arusaActionStyles(variant)} hover:underline ${className}`} />
);

export { ArusaLink };
export type { ArusaLinkProps };
