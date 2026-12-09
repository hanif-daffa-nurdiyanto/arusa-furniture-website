import type { Blog, BlogSummary, BlogFilters, BlogInput, BlogList, PublicBlog } from "../types";

class BlogRequestError extends Error {
  constructor(message: string, public status = 500, public fields: Record<string, string> = {}) { super(message); }
}
const parseResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new BlogRequestError(result?.error || "Permintaan artikel gagal.", response.status, result?.fields);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
};
const blogParams = (filters: BlogFilters) => new URLSearchParams({ search: filters.search, page: String(filters.page), ...(filters.status && { status: filters.status }) });
const fetchPublicBlogs = (filters: BlogFilters, signal: AbortSignal): Promise<BlogList<PublicBlog>> => fetch(`/api/blog?${blogParams(filters)}`, { signal, cache: "no-store" }).then(parseResponse<BlogList<PublicBlog>>);
const fetchAdminBlogs = (filters: BlogFilters, signal: AbortSignal): Promise<BlogList<BlogSummary>> => fetch(`/api/cms/blog?${blogParams(filters)}`, { signal, cache: "no-store" }).then(parseResponse<BlogList<BlogSummary>>);
const fetchAdminBlog = (id: string, signal: AbortSignal): Promise<Blog> => fetch(`/api/cms/blog/${id}`, { signal, cache: "no-store" }).then(parseResponse<Blog>);
const submitBlog = (input: BlogInput, id?: string): Promise<Blog> => fetch(id ? `/api/cms/blog/${id}` : "/api/cms/blog", {
  method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input),
}).then(parseResponse<Blog>);
const removeBlog = ({ id, version }: { id: string; version: number }): Promise<void> => fetch(`/api/cms/blog/${id}?version=${version}`, { method: "DELETE", headers: { "X-CMS-Request": "1" } }).then(parseResponse<void>);

export { BlogRequestError, blogParams, fetchPublicBlogs, fetchAdminBlogs, fetchAdminBlog, submitBlog, removeBlog };
