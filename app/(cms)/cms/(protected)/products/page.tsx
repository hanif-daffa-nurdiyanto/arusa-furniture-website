import { Suspense } from "react";
import { CmsProductsPage } from "@/modules/products";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "CMS Produk" };
const Page = () => (
  <Suspense fallback={<PageSkeleton />}><CmsProductsPage /></Suspense>
);

export { metadata, Page as default };
