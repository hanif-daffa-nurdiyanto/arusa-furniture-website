import { Suspense } from "react";
import { BlogDetailPage, getBlogMetadata } from "@/modules/blog";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const Page = (props: { params: Promise<{ slug: string }> }) => (
  <Suspense fallback={<PageSkeleton />}><BlogDetailPage {...props} /></Suspense>
);

export { getBlogMetadata as generateMetadata, Page as default };
