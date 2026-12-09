import { Suspense } from "react";
import { LookbooksPage } from "@/modules/site-pages/components/lookbook-pages";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "Lookbook | Arusa" };
const Page = () => <Suspense fallback={<PageSkeleton />}><LookbooksPage /></Suspense>;

export { metadata, Page as default };
