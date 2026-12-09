import { SiteText } from "@/shared/site/site-text";
const PageSkeleton = () => (
  <div role="status" className="space-y-4 p-8 motion-safe:animate-pulse">
    <span className="sr-only"><SiteText text={"Memuat halaman…"} /></span>
    <div className="h-5 w-24 bg-border" />
    <div className="h-9 w-2/3 bg-border" />
    <div className="h-24 bg-border" />
  </div>
);

export { PageSkeleton };
