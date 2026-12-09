import { Suspense } from "react";
import { CmsBlogsPage } from "@/modules/blog";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "CMS Blog" };
const Page = () => (
  <Suspense fallback={<PageSkeleton />}><CmsBlogsPage /></Suspense>
);

export { metadata, Page as default };
