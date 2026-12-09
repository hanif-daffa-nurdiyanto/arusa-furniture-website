import { Suspense } from "react";
import { CmsAboutPage } from "@/modules/about";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "CMS Tentang Kami" };
const Page = () => <Suspense fallback={<PageSkeleton />}><CmsAboutPage /></Suspense>;

export { metadata, Page as default };
