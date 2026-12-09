import { Suspense } from "react";
import { ContactCmsPage } from "@/modules/contact";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "CMS Kontak" };
const Page = () => <Suspense fallback={<PageSkeleton />}><ContactCmsPage /></Suspense>;

export { metadata, Page as default };
