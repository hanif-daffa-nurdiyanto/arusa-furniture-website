const actionVariants = {
  filled: "rounded-arusa-button bg-arusa-linen px-9 py-2",
  outline: "rounded-arusa-button border border-arusa-oyster px-8.75 py-1.75",
  text: "px-9",
} as const;

type ArusaActionVariant = keyof typeof actionVariants;

// Border is inset in Figma: compensate padding so filled/outline both have
// the same 30px height and label-dependent intrinsic width.
const arusaActionStyles = (variant: ArusaActionVariant) => (
  `inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-arusa-body text-arusa-label text-arusa-stormy uppercase underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-arusa-stormy ${actionVariants[variant]}`
);

export { arusaActionStyles };
export type { ArusaActionVariant };
