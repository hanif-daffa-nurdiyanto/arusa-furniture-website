import { Suspense } from "react";
import { PublishedHome, HomeLoading, getHomeMetadata } from "@/modules/home";
const generateMetadata = getHomeMetadata;
const Page = () => <Suspense fallback={<HomeLoading />}><PublishedHome /></Suspense>;
export { generateMetadata };
export default Page;
