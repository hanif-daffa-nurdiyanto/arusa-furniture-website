import { Suspense } from "react";
import { CmsSectionPage } from "@/modules/backoffice";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const Page = (props: { params: Promise<{ section: string }> }) => (
  <Suspense fallback={<PageSkeleton />}><CmsSectionPage {...props} /></Suspense>
);

export { Page as default };
