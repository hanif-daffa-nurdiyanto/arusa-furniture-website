import { Suspense } from "react";
import { CmsBlogEditorPage } from "@/modules/blog";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "Edit artikel" };
const Page = (props: { params: Promise<{ id: string }> }) => (
  <Suspense fallback={<PageSkeleton />}><CmsBlogEditorPage {...props} /></Suspense>
);

export { metadata, Page as default };
