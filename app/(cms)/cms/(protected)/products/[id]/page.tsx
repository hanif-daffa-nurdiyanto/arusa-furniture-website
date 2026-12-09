import { Suspense } from "react";
import { CmsProductEditorPage } from "@/modules/products";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "Edit produk" };
const Page = (props: { params: Promise<{ id: string }> }) => (
  <Suspense fallback={<PageSkeleton />}><CmsProductEditorPage {...props} /></Suspense>
);

export { metadata, Page as default };
