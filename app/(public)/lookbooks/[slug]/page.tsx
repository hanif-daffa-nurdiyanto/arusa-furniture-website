import { Suspense } from "react";
import { LookbookDetailPage } from "@/modules/site-pages/components/lookbook-pages";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const Page = (props: { params: Promise<{ slug: string }> }) => <Suspense fallback={<PageSkeleton />}><LookbookDetailPage {...props} /></Suspense>;

export { Page as default };
