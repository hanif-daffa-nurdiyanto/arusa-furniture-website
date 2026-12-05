import type { ProductCardData } from "@/modules/catalog";

const productHighlight = {
  title: "Native light chair",
  description: "Refinement Chair with Ripped Seat, made of retro Eucalyptus wood, of great resistance, Kiln dried, made with a spike system and painted with P.U. (Polyurethane) With its entire structure painted in wood, it offers a lot of elegance to your environment and when cleaning is very easy, as it is washable and light for movement. Enough of receiving visitors and not having a place to accommodate them. With the chair, your days as a host will be marked by a lot of elegance and sophistication.",
  image: { src: "/arusa/images/native-light-chair-highlight.png", alt: "Cream sofa with cushions and a round wooden coffee table" },
  href: "#product-native-light-chair",
};

const lifestyleProducts: ProductCardData[] = [
  { id: "iglenix-vase", name: "Iglenix vase", priceLabel: "$2,299", image: { src: "/arusa/images/iglenix-vase.png", alt: "Natural rattan armchair" } },
  { id: "atajux-lamp", name: "Atajux lamp", priceLabel: "$2,399", image: { src: "/arusa/images/atajux-lamp.png", alt: "Navy bedside cabinet with gold handles and legs" } },
];

const lookbook = {
  description: "The pieces stand out for their contemporary straight lines and imposing presence. Current, following the world trend of the great masters, the furniture stands out for its noble and innovative materials, composing sophisticated and exclusive environments.",
  image: { src: "/arusa/images/lookbook-main.png", alt: "Cream rug with a geometric dark line pattern" },
  metadata: [
    { label: "Materials", value: "Ceramic, glass, iron, wood" },
    { label: "Produced in", value: "Canada, Italy, United States" },
    { label: "Categories", value: "Decoration, lamp, furniture" },
  ],
};

// Labels/prices repeat in the reference, while each row uses different imagery.
const lookbookProducts: ProductCardData[] = [
  { id: "lookbook-01", name: "Native iron chair", priceLabel: "$4,990", image: { src: "/arusa/images/lookbook-product-01.png", alt: "Dark blue corner sofa" } },
  { id: "lookbook-02", name: "Century dashe", priceLabel: "$1,799", image: { src: "/arusa/images/lookbook-product-02.png", alt: "Wooden two-drawer bedside cabinet with gold legs" } },
  { id: "lookbook-03", name: "Native light chair", priceLabel: "$4,990", image: { src: "/arusa/images/lookbook-product-03.png", alt: "Pendant light with green glass globes" } },
  { id: "lookbook-04", name: "Paola wood lamp", priceLabel: "$5,990", image: { src: "/arusa/images/atajux-lamp.png", alt: "Navy bedside cabinet with gold handles and legs" } },
  { id: "lookbook-05", name: "Native iron chair", priceLabel: "$4,990", image: { src: "/arusa/images/lookbook-product-05.png", alt: "Grey corner sofa" } },
  { id: "lookbook-06", name: "Century dashe", priceLabel: "$1,799", image: { src: "/arusa/images/lookbook-product-06.png", alt: "Cream bedside cabinet with a woven front" } },
  { id: "lookbook-07", name: "Native light chair", priceLabel: "$4,990", image: { src: "/arusa/images/lookbook-product-07.png", alt: "Pendant light with multicoloured glass globes" } },
  { id: "lookbook-08", name: "Paola wood lamp", priceLabel: "$5,990", image: { src: "/arusa/images/lookbook-product-08.png", alt: "Round speckled ceramic lamp base" } },
];

export { productHighlight, lifestyleProducts, lookbook, lookbookProducts };
