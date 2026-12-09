import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
import { Suspense } from "react";
import { ProductsPage } from "@/modules/products";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const generateMetadata = localizedPageMetadata("Produk", "Products");
const Page = (props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) => (
  <Suspense fallback={<PageSkeleton />}><ProductsPage {...props} /></Suspense>
);

export { generateMetadata, Page as default };
