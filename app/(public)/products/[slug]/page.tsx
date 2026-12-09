import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
import { Suspense } from "react";
import { ProductDetailPage } from "@/modules/products";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const generateMetadata = localizedPageMetadata("Detail produk", "Product details");
const Page = (props: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) => (
  <Suspense fallback={<PageSkeleton />}><ProductDetailPage {...props} /></Suspense>
);

export { generateMetadata, Page as default };
