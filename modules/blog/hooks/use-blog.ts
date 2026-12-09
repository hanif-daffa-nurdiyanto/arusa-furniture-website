"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BlogRequestError, fetchAdminBlog, fetchAdminBlogs, fetchPublicBlogs, submitBlog, removeBlog } from "../lib/blog-api";
import type { BlogFilters, BlogInput, BlogList, PublicBlog } from "../types";

const blogKeys = { all: ["blog"] as const, detail: (id: string) => ["blog", "admin-detail", id] as const };
const retryBlog = (attempt: number, error: Error) => !(error instanceof BlogRequestError && error.status < 500) && attempt < 1;
const useAdminBlogs = (filters: BlogFilters) => useQuery({ queryKey: ["blog", "admin", filters], queryFn: ({ signal }) => fetchAdminBlogs(filters, signal), placeholderData: keepPreviousData, retry: retryBlog });
const useAdminBlog = (id: string) => useQuery({ queryKey: blogKeys.detail(id), queryFn: ({ signal }) => fetchAdminBlog(id, signal), retry: retryBlog });
const usePublicBlogs = (filters: BlogFilters, initialData: BlogList<PublicBlog>) => useQuery({ queryKey: ["blog", "public", filters], queryFn: ({ signal }) => fetchPublicBlogs(filters, signal), initialData, placeholderData: keepPreviousData, retry: retryBlog });
const useSaveBlog = (id?: string) => {
  const client = useQueryClient();
  return useMutation({ mutationFn: (input: BlogInput) => submitBlog(input, id), onSuccess: async (saved) => {
    client.setQueryData(blogKeys.detail(saved.id), saved);
    await Promise.all([client.invalidateQueries({ queryKey: blogKeys.all }), client.invalidateQueries({ queryKey: ["media"] }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]);
  } });
};
const useDeleteBlog = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: removeBlog, onSuccess: async (_result, { id }) => {
    client.removeQueries({ queryKey: blogKeys.detail(id) });
    await Promise.all([client.invalidateQueries({ queryKey: blogKeys.all }), client.invalidateQueries({ queryKey: ["media"] }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]);
  } });
};

export { useAdminBlogs, useAdminBlog, usePublicBlogs, useSaveBlog, useDeleteBlog };
