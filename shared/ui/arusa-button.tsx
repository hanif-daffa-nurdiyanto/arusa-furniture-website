import type { ComponentProps } from "react";
import { arusaActionStyles, type ArusaActionVariant } from "./arusa-action-styles";

type ArusaButtonProps = ComponentProps<"button"> & {
  variant?: ArusaActionVariant;
};

const ArusaButton = ({ variant = "filled", type = "button", className = "", ...props }: ArusaButtonProps) => (
  <button
    {...props}
    type={type}
    className={`${arusaActionStyles(variant)} hover:enabled:underline disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
  />
);

export { ArusaButton };
export type { ArusaButtonProps };
