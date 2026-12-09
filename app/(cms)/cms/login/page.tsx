import { Suspense } from "react";
import { LoginPage } from "@/modules/auth";
import { PageSkeleton } from "@/shared/ui/page-skeleton";

const metadata = { title: "Login CMS" };
const Page = () => <Suspense fallback={<PageSkeleton />}><LoginPage /></Suspense>;

export { metadata, Page as default };
