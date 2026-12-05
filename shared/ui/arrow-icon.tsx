type ArrowDirection = "up-right" | "up" | "down" | "left";
type ArrowIconProps = { direction?: ArrowDirection; className?: string };
const arrowPaths: Record<ArrowDirection, string> = {
  "up-right": "M7 17 17 7 M7 7h10v10",
  up: "M12 19V5 M5 12l7-7 7 7",
  down: "M12 5v14 M5 12l7 7 7-7",
  left: "M19 12H5 M12 5l-7 7 7 7",
};
const ArrowIcon = ({ direction = "up-right", className = "" }: ArrowIconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={`inline-block size-4 shrink-0 align-middle ${className}`}><path d={arrowPaths[direction]} /></svg>
);
export { ArrowIcon };
export type { ArrowIconProps, ArrowDirection };
