import type { ContentImageData } from "@/shared/ui/content-image";

type ProductCardData = {
  id: string;
  href?: string;
  name: string;
  priceLabel: string;
  image: ContentImageData;
};

export type { ProductCardData };
