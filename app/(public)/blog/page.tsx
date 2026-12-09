import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
import { Suspense } from "react";
import { BlogsPage } from "@/modules/blog";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const generateMetadata = localizedPageMetadata("Blog", "Articles");
const Page = (props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) => (
  <Suspense fallback={<PageSkeleton />}><BlogsPage {...props} /></Suspense>
);

export { generateMetadata, Page as default };
