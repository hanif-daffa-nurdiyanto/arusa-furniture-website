import type { ComponentProps, ReactNode } from "react";

const headingSizes = {
  hero: "text-arusa-h4 md:text-arusa-h1",
  section: "text-arusa-h4 md:text-arusa-h2",
  small: "text-arusa-h4",
} as const;

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
type ArusaHeadingProps = ComponentProps<"h2"> & {
  as?: HeadingTag;
  size?: keyof typeof headingSizes;
};

// Semantic level and visual size are independent. The md breakpoint is an
// implementation choice; Figma supplies 375px and 1440px endpoints only.
const ArusaHeading = ({ as: Tag = "h2", size = "section", className = "", ...props }: ArusaHeadingProps) => (
  <Tag {...props} className={`font-arusa-display ${headingSizes[size]} ${className}`} />
);

const ArusaParagraph = ({ className = "", ...props }: ComponentProps<"p">) => (
  <p {...props} className={`font-arusa-body text-arusa-body ${className}`} />
);

const ArusaLabel = ({ className = "", ...props }: ComponentProps<"p">) => (
  <p {...props} className={`font-arusa-body text-arusa-label uppercase ${className}`} />
);

const ArusaEmphasis = ({ children }: { children: ReactNode }) => (
  <em className="not-italic md:italic">{children}</em>
);

export { ArusaHeading, ArusaParagraph, ArusaLabel, ArusaEmphasis };
export type { ArusaHeadingProps };
