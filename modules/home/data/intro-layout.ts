type CollageSlot = { left: number; top: number; width: number; height: number };
type IntroLayout = { id: "top-center" | "left-top" | "left-bottom" | "right-top" | "right-middle" | "bottom-right"; mobile: CollageSlot; desktop: CollageSlot };
// Layout geometry belongs to the design; imagery and copy come from the release.
const introLayout: IntroLayout[] = [
  { id: "top-center", mobile: { left: 32, top: 41, width: 147, height: 114 }, desktop: { left: 537, top: 30, width: 332, height: 259 } },
  { id: "left-top", mobile: { left: -65, top: 238, width: 102, height: 81 }, desktop: { left: 38, top: 211, width: 231, height: 184 } },
  { id: "left-bottom", mobile: { left: -130, top: 507, width: 182, height: 128 }, desktop: { left: 0, top: 503, width: 413, height: 290 } },
  { id: "right-top", mobile: { left: 292, top: 126, width: 76, height: 58 }, desktop: { left: 1068, top: 262, width: 172, height: 132 } },
  { id: "right-middle", mobile: { left: 353, top: 222, width: 88, height: 93 }, desktop: { left: 1240, top: 451, width: 200, height: 210 } },
  { id: "bottom-right", mobile: { left: 252, top: 571, width: 156, height: 126 }, desktop: { left: 887, top: 690, width: 355, height: 285 } },
];
export { introLayout };
export type { IntroLayout };
