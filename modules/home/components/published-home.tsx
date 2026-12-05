import type { Metadata } from "next";
import { getHomeContent } from "../server/home-content";
import { HomePage } from "./home-page";
import { RetryHomeButton } from "./retry-home-button";

const HomeLoading = () => <main className="flex min-h-screen items-center justify-center bg-arusa-white p-6 text-arusa-stormy"><p role="status">Loading collection…</p></main>;
const PublishedHome = async () => {
  const state = await getHomeContent();
  if (state.status === "ready") return <HomePage content={state.content} />;
  return <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-arusa-white px-6 text-center text-arusa-stormy"><h1 className="font-arusa-display text-arusa-h4 md:text-arusa-h2">{state.status === "unpublished" ? "A considered space, coming soon." : "We’ll be back shortly."}</h1><p>{state.status === "unpublished" ? "Our collection will be available soon. Please visit again." : "The collection is temporarily unavailable. Please try again."}</p>{state.status === "unavailable" && <RetryHomeButton />}</main>;
};
const getHomeMetadata = async (): Promise<Metadata> => {
  const state = await getHomeContent();
  if (state.status !== "ready") return { title: state.status === "unpublished" ? "Collection coming soon" : "Collection temporarily unavailable", description: "Please visit again soon.", robots: { index: false, follow: false } };
  return { title: state.content.site.seo.title, description: state.content.site.seo.description, robots: { index: true, follow: true }, openGraph: { title: state.content.site.seo.title, description: state.content.site.seo.description, locale: state.content.site.locale, type: "website" } };
};
export { PublishedHome, HomeLoading, getHomeMetadata };
