import "server-only";

import type { Metadata } from "next";
import { getPublicBlog } from "./blog-service";

const getBlogMetadata = async ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => {
  const article = await getPublicBlog((await params).slug);
  if (!article) return { title: "Artikel tidak ditemukan", robots: { index: false, follow: false } };
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.summary;
  return { title, description: description || undefined, openGraph: { type: "article", title, description: description || undefined } };
};

export { getBlogMetadata };
