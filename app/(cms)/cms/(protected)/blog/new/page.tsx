import { Suspense } from "react";
import { CmsNewBlogPage } from "@/modules/blog";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "Tambah artikel" };
const Page = () => (
  <Suspense fallback={<PageSkeleton />}><CmsNewBlogPage /></Suspense>
);

export { metadata, Page as default };
