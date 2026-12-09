"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton } from "@/shared/site/localized-elements";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { Pagination } from "@/shared/ui/pagination";
import { CatalogSearch } from "@/shared/ui/catalog-search";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { usePublicBlogs } from "../hooks/use-blog";
import { blogParams } from "../lib/blog-api";
import type { BlogFilters, BlogList, PublicBlog } from "../types";

const BlogCatalog = ({ filters, initialData }: { filters: BlogFilters; initialData: BlogList<PublicBlog> }) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const query = usePublicBlogs(filters, initialData);
  const data = query.data;
  const href = (page: number) => `/blog?${blogParams({ ...filters, page })}`;
  return (
    <div className="space-y-6">
      <header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / Journal</p><h1 className="arusa-page-title">Reader stories</h1><p className="arusa-page-description"><SiteText text="Ide, panduan, dan cerita untuk menghadirkan suasana baru di ruang Anda." /></p></header>
      <CatalogSearch key={filters.search} label="Cari artikel" search={filters.search} pending={pending}
        onApply={(search) => startTransition(() => router.push(`/blog?${blogParams({ search, page: 1 })}`, { scroll: false }))} />
      <p role="status" className="text-sm text-muted"><SiteText text={pending || query.isFetching ? "Memperbarui artikel…" : `${data.total} artikel`} /></p>
      {query.error && <div role="alert" className="space-y-3 text-sm text-destructive"><p><SiteText text={query.error.message} /></p><SiteButton type="button" onClick={() => query.refetch()} className="underline"><SiteText text={"Coba kembali"} /></SiteButton></div>}
      {data.items.length === 0 && <div className="public-panel space-y-4 p-12 text-center"><p className="text-muted"><SiteText text={"Belum ada artikel pada halaman ini."} /></p><Link href="/blog" className="underline"><SiteText text={"Lihat semua artikel"} /></Link></div>}
      <div aria-busy={pending || query.isFetching} className="grid gap-x-8 gap-y-16 pt-6 md:grid-cols-2 lg:grid-cols-3">
        {data.items.map((article) => <Link key={article.slug} href={`/blog/${article.slug}`} className="public-card group flex min-w-0 flex-col">
          {article.cover ? <Image src={`/api/blog/${article.slug}/images/${article.cover.id}`} alt={article.cover.alt || article.title} width={640} height={480} unoptimized className="aspect-4/3 w-full object-cover transition-opacity group-hover:opacity-85" /> : <div className="flex aspect-4/3 items-center justify-center border border-border bg-surface text-sm text-muted"><SiteText text={"Cerita & inspirasi"} /></div>}
          <div className="flex flex-1 flex-col py-5">{article.publishedAt && <time dateTime={article.publishedAt} className="block text-xs text-muted">{article.publishedAt.slice(0, 10)}</time>}
          {article.author && <p className="mt-2 text-xs text-muted"><SiteText text={"Oleh "} />{article.author.name}</p>}
          <h2 className="mt-4 font-arusa-display text-3xl leading-tight sm:text-4xl">{article.title}</h2><p className="mt-2 line-clamp-3 text-sm leading-6 text-muted">{article.summary}</p><span className="mt-auto flex items-center gap-2 pt-6 text-xs tracking-wider text-primary uppercase"><SiteText text="Read story" /><span aria-hidden="true">↗</span></span></div>
        </Link>)}
      </div>
      <Pagination label="Halaman artikel" page={filters.page} totalPages={Math.ceil(data.total / data.pageSize)}
        href={href} disabled={pending || query.isPlaceholderData} />
    </div>
  );
};

export { BlogCatalog };
