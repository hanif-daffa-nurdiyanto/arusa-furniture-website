import type { RichDocument } from "@/shared/rich-text/types";

type BlogInput = { title: string; slug: string; summary: string; seoTitle: string; seoDescription: string; content: RichDocument; status: "DRAFT" | "PUBLISHED"; coverId: string | null; version?: number };
type BlogCover = { id: string; alt: string; name: string };
type Blog = BlogInput & { published?: BlogInput | null; id: string; version: number; cover: BlogCover | null; publishedAt: string | null; author: { name: string } | null; updatedAt: string };
type BlogSummary = Omit<Blog, "content" | "published">;
type PublicBlog = Pick<Blog, "title" | "slug" | "summary" | "cover" | "publishedAt" | "author">;
type BlogFilters = { search: string; page: number; status?: "DRAFT" | "PUBLISHED" | "" };
type BlogList<T> = { items: T[]; total: number; page: number; pageSize: number };

export type { BlogInput, BlogCover, Blog, BlogSummary, PublicBlog, BlogFilters, BlogList };
