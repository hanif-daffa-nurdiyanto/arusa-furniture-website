"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchAdminProduct, fetchAdminProducts, fetchPublicProducts, ProductRequestError, removeProduct, submitProduct } from "../lib/product-api";
import type { Product, ProductFilters, ProductInput, ProductList, PublicProduct } from "../types";

const productKeys = {
  all: ["products"] as const,
  adminList: (filters: ProductFilters) => ["products", "admin", filters] as const,
  detail: (id: string) => ["products", "admin-detail", id] as const,
  publicList: (filters: ProductFilters) => ["products", "public", filters] as const,
};
const retryProduct = (attempt: number, error: Error) => !(error instanceof ProductRequestError && error.status < 500) && attempt < 1;
const useAdminProducts = (filters: ProductFilters) => useQuery({ queryKey: productKeys.adminList(filters), queryFn: ({ signal }) => fetchAdminProducts(filters, signal), placeholderData: keepPreviousData, retry: retryProduct });
const useAdminProduct = (id: string) => useQuery({ queryKey: productKeys.detail(id), queryFn: ({ signal }) => fetchAdminProduct(id, signal), retry: retryProduct });
const usePublicProducts = (filters: ProductFilters, initialData: ProductList<PublicProduct>) => useQuery({
  queryKey: productKeys.publicList(filters), queryFn: ({ signal }) => fetchPublicProducts(filters, signal), initialData, placeholderData: keepPreviousData, retry: retryProduct,
});
const useSaveProduct = (id?: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => submitProduct(input, id),
    onSuccess: async (saved) => {
      client.setQueryData(productKeys.detail(saved.id), saved);
      await Promise.all([client.invalidateQueries({ queryKey: productKeys.all }), client.invalidateQueries({ queryKey: ["media"] }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]);
    },
  });
};
const useDeleteProduct = () => {
  const client = useQueryClient();
  return useMutation({ mutationFn: removeProduct, onSuccess: async (_result, { id }) => {
    client.removeQueries({ queryKey: productKeys.detail(id) });
    await Promise.all([client.invalidateQueries({ queryKey: productKeys.all }), client.invalidateQueries({ queryKey: ["media"] }), client.invalidateQueries({ queryKey: ["cms", "counts"] })]);
  } });
};

const useProductStatus = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (product: Product) => submitProduct({
      name: product.name, slug: product.slug, summary: product.summary, description: product.description,
      price: product.price, discount: product.discount,
      category: product.category, status: product.status === "DRAFT" ? "PUBLISHED" : "DRAFT",
      version: product.version, mediaIds: product.images.map((image) => image.id),
    }, product.id),
    onMutate: async (product) => {
      await client.cancelQueries({ queryKey: ["products", "admin"] });
      const snapshot = client.getQueriesData<ProductList<Product>>({ queryKey: ["products", "admin"] });
      client.setQueriesData<ProductList<Product>>({ queryKey: ["products", "admin"] }, (previous) => previous && ({
        ...previous, items: previous.items.map((item) => item.id === product.id ? { ...item, status: item.status === "DRAFT" ? "PUBLISHED" : "DRAFT" } : item),
      }));
      return { snapshot };
    },
    onError: (_error, product, context) => context?.snapshot.forEach(([key, data]) => {
      const original = data?.items.find((item) => item.id === product.id);
      if (!original) return;
      client.setQueryData<ProductList<Product>>(key, (current) => current && ({
        ...current, items: current.items.map((item) => item.id === product.id ? { ...item, status: original.status } : item),
      }));
    }),
    onSuccess: (saved) => { client.setQueryData(productKeys.detail(saved.id), saved); },
    onSettled: () => client.invalidateQueries({ queryKey: productKeys.all }),
  });
};

export { useAdminProducts, useAdminProduct, usePublicProducts, useSaveProduct, useDeleteProduct, useProductStatus };
