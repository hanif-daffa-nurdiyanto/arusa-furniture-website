import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
import { Suspense } from "react";
import { AboutPage } from "@/modules/about";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const generateMetadata = localizedPageMetadata("Tentang kami", "About us");
const Page = () => <Suspense fallback={<PageSkeleton />}><AboutPage /></Suspense>;

export { generateMetadata, Page as default };
