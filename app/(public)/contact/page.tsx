import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
import { Suspense } from "react";
import { ContactPage } from "@/modules/contact";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const generateMetadata = localizedPageMetadata("Hubungi kami", "Contact us");
const Page = () => <Suspense fallback={<PageSkeleton />}><ContactPage /></Suspense>;

export { generateMetadata, Page as default };
