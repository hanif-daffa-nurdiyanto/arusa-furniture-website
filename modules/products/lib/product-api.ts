import type { Product, ProductFilters, ProductInput, ProductList, PublicProduct } from "../types";

class ProductRequestError extends Error {
  constructor(message: string, public status = 500, public fields: Record<string, string> = {}) { super(message); }
}
const parseResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new ProductRequestError(result?.error || "Permintaan produk gagal.", response.status, result?.fields);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
};
const productParams = (filters: ProductFilters) => new URLSearchParams({
  search: filters.search, category: filters.category, page: String(filters.page), status: filters.status || "",
});
const fetchPublicProducts = (filters: ProductFilters, signal: AbortSignal): Promise<ProductList<PublicProduct>> => (
  fetch(`/api/products?${productParams(filters)}`, { signal, cache: "no-store" }).then(parseResponse<ProductList<PublicProduct>>)
);
const fetchAdminProducts = (filters: ProductFilters, signal: AbortSignal): Promise<ProductList<Product>> => (
  fetch(`/api/cms/products?${productParams(filters)}`, { signal, cache: "no-store" }).then(parseResponse<ProductList<Product>>)
);
const fetchAdminProduct = (id: string, signal: AbortSignal): Promise<Product> => (
  fetch(`/api/cms/products/${id}`, { signal, cache: "no-store" }).then(parseResponse<Product>)
);
const submitProduct = (input: ProductInput, id?: string): Promise<Product> => fetch(id ? `/api/cms/products/${id}` : "/api/cms/products", {
  method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input),
}).then(parseResponse<Product>);
const removeProduct = ({ id, version }: { id: string; version: number }): Promise<void> => (
  fetch(`/api/cms/products/${id}?version=${version}`, { method: "DELETE", headers: { "X-CMS-Request": "1" } }).then(parseResponse<void>)
);

export { ProductRequestError, productParams, fetchPublicProducts, fetchAdminProducts, fetchAdminProduct, submitProduct, removeProduct };
