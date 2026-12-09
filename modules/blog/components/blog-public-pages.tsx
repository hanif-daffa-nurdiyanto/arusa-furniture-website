import { getSiteSettings } from "@/modules/settings/server/site-settings";
import { richTextOutline } from "@/shared/rich-text/outline";
import { BlogSidebar } from "./blog-sidebar";
import { SiteText } from "@/shared/site/site-text";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { notFound } from "next/navigation";
import { RichTextContent } from "@/shared/rich-text/rich-text-content";
import type { BlogList, PublicBlog } from "../types";
import { BlogError, parseBlogFilters } from "../lib/blog-validation";
import { getPublicBlog, listBlogs } from "../server/blog-service";
import { BlogCatalog } from "./blog-catalog";

const BlogsPage = async ({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) => {
  const params = new URLSearchParams();
  Object.entries(await searchParams).forEach(([key, value]) => { if (typeof value === "string") params.set(key, value); });
  let filters;
  try { filters = parseBlogFilters(params); }
  catch (error) { if (!(error instanceof BlogError)) throw error; return <div className="space-y-4"><h1 className="text-3xl"><SiteText text={"Pencarian tidak valid"} /></h1><Link href="/blog" className="underline"><SiteText text={"Kembali ke blog"} /></Link></div>; }
  const initialData = await listBlogs(filters) as BlogList<PublicBlog>;
  return <BlogCatalog filters={filters} initialData={initialData} />;
};

const BlogDetailPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const article = await getPublicBlog(slug);
  if (!article) notFound();
  const settings = await getSiteSettings();
  const outline = richTextOutline(article.content);
  const headingIds = Object.fromEntries(outline.map((heading) => [heading.key, heading.id]));
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-8">
    <article className="min-w-0 space-y-8 lg:pr-10">
      <Link href="/blog" className={cmsButtonClass("ghost")}><ArrowLeft size={16} aria-hidden="true" /><SiteText text={"Kembali ke artikel"} /></Link>
      <header className="space-y-5"><p className="text-xs uppercase tracking-widest text-primary"><SiteText text={"Cerita & inspirasi"} /></p><h1 className="font-arusa-display text-5xl leading-[0.95] tracking-[-0.04em] sm:text-6xl lg:text-7xl">{article.title}</h1>
        {article.publishedAt && <time dateTime={article.publishedAt} className="flex items-center gap-2 text-sm text-muted"><CalendarDays size={16} aria-hidden="true" />{article.publishedAt.slice(0, 10)}</time>}
        <p className="text-lg leading-8 text-muted">{article.summary}</p>
      </header>
      {article.cover && <Image src={`/api/blog/${article.slug}/images/${article.cover.id}`} alt={article.cover.alt || article.title} width={1200} height={900} unoptimized loading="eager" className="aspect-16/10 w-full object-cover" />}
      <RichTextContent content={article.content} headingIds={headingIds} />
    </article>
    <BlogSidebar author={article.author} headings={settings.blogShowIndex ? outline : []} />
    </div>
  );
};

export { BlogsPage, BlogDetailPage };
