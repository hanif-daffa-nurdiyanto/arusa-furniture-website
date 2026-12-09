import { Suspense } from "react";
import { CmsNewProductPage } from "@/modules/products";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "Tambah produk" };
const Page = () => (
  <Suspense fallback={<PageSkeleton />}><CmsNewProductPage /></Suspense>
);

export { metadata, Page as default };
