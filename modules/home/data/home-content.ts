import type { ProductCardData } from "@/modules/catalog";

const brandStory = {
  title: "Creating perfect lines and imposing presence",
  description: "Developed the concept of exclusivity, a Arusa features timeless furniture, with natural fabrics, curved lines, plenty of mirrors and classic design, which can be incorporated into any decor project. The pieces enchant for their sobriety, to last for generations, faithful to the shapes of each period, with a touch of the present.",
};

// Preserve the reference's labels even where the photograph shows another item.
// A CMS adapter can later supply the same presentation contract.
const featuredProducts: ProductCardData[] = [
  { id: "native-iron-chair", name: "Native iron chair", priceLabel: "$4,990", image: { src: "/arusa/images/featured-native-iron-chair.png", alt: "Folded blue bedding" } },
  { id: "century-dashe", name: "Century dashe", priceLabel: "$1,799", image: { src: "/arusa/images/featured-century-dashe.png", alt: "Two globe lamps on pale green bases" } },
  { id: "native-light-chair", name: "Native light chair", priceLabel: "$4,990", image: { src: "/arusa/images/featured-native-light-chair.png", alt: "Rounded upholstered cream chair" } },
  { id: "paola-wood-lamp", name: "Paola wood lamp", priceLabel: "$5,990", image: { src: "/arusa/images/featured-paola-wood-lamp.png", alt: "Dark green cushions" } },
];

type CollageSlot = { left: number; top: number; width: number; height: number };
type IntroImage = { id: string; src: string; mobile: CollageSlot; desktop: CollageSlot };

// Positions relative to intro start: y=701 mobile / y=737 desktop.
const introImages: IntroImage[] = [
  { id: "top-center", src: "/arusa/images/intro-top-center.png", mobile: { left: 32, top: 41, width: 147, height: 114 }, desktop: { left: 537, top: 30, width: 332, height: 259 } },
  { id: "left-top", src: "/arusa/images/intro-left-top.png", mobile: { left: -65, top: 238, width: 102, height: 81 }, desktop: { left: 38, top: 211, width: 231, height: 184 } },
  { id: "left-bottom", src: "/arusa/images/intro-left-bottom.png", mobile: { left: -130, top: 507, width: 182, height: 128 }, desktop: { left: 0, top: 503, width: 413, height: 290 } },
  { id: "right-top", src: "/arusa/images/intro-right-top.png", mobile: { left: 292, top: 126, width: 76, height: 58 }, desktop: { left: 1068, top: 262, width: 172, height: 132 } },
  { id: "right-middle", src: "/arusa/images/intro-right-middle.png", mobile: { left: 353, top: 222, width: 88, height: 93 }, desktop: { left: 1240, top: 451, width: 200, height: 210 } },
  { id: "bottom-right", src: "/arusa/images/intro-bottom-right.png", mobile: { left: 252, top: 571, width: 156, height: 126 }, desktop: { left: 887, top: 690, width: 355, height: 285 } },
];

export { brandStory, featuredProducts, introImages };
export type { IntroImage };
