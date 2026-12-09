import type { RichDocument } from "@/shared/rich-text/types";

type ProductStatus = "DRAFT" | "PUBLISHED";
type ProductInput = {
  name: string; slug: string; summary: string; description: RichDocument;
  price?: number | null; discount?: number; category: string; status: ProductStatus; mediaIds: string[]; version?: number;
};
type ProductImage = { id: string; alt: string; name: string };
type Product = Omit<ProductInput, "mediaIds" | "version"> & {
  price: number | null; discount: number; published?: ProductInput | null; id: string; version: number; images: ProductImage[]; updatedAt: string;
};
type ProductFilters = { search: string; category: string; page: number; status?: ProductStatus | "" };
type ProductList<T> = { items: T[]; total: number; page: number; pageSize: number; categories: string[] };
type PublicProduct = Pick<Product, "name" | "slug" | "summary" | "category" | "images" | "price" | "discount">;
type ProductReview = { id: string; reviewerName: string; rating: number; content: string; createdAt: string };
type PublicProductDetail = PublicProduct & {
  description: RichDocument; reviews: ProductReview[]; reviewTotal: number;
  averageRating: number | null; reviewPage: number;
};

export type { ProductStatus, ProductInput, Product, ProductImage, ProductFilters, ProductList, PublicProduct, PublicProductDetail };
