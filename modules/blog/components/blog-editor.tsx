"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { PageSkeleton } from "@/shared/ui/page-skeleton";
import { useAdminBlog } from "../hooks/use-blog";
import { BlogForm } from "./blog-form";

const BlogEditor = ({ id }: { id: string }) => {
  const query = useAdminBlog(id);
  return <>
    {query.isPending && <PageSkeleton />}
    {query.error && <div role="alert" className="space-y-4"><p><SiteText text={query.error.message} /></p><Link href="/cms/blog" className="underline"><SiteText text={"Kembali ke blog"} /></Link></div>}
    {query.data && <BlogForm key={id} blog={query.data} />}
  </>;
};

export { BlogEditor };
