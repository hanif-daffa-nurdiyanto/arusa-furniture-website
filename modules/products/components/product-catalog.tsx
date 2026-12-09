"use client";

import { ProductPrice } from "@/modules/marketplace/client";
import { SiteText } from "@/shared/site/site-text";
import { SiteButton } from "@/shared/site/localized-elements";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { Pagination } from "@/shared/ui/pagination";
import { CatalogSearch } from "@/shared/ui/catalog-search";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { ProductFilters, ProductList, PublicProduct } from "../types";
import { productParams } from "../lib/product-api";
import { usePublicProducts } from "../hooks/use-products";

const ProductCatalog = ({ filters, initialData }: { filters: ProductFilters; initialData: ProductList<PublicProduct> }) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const query = usePublicProducts(filters, initialData);
  const data = query.data;
  const href = (page: number) => `/products?${productParams({ ...filters, page })}`;

  return (
    <div className="space-y-6">
      <header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / Collection</p><h1 className="arusa-page-title"><SiteText text="Timeless pieces. Considered details." /></h1><p className="arusa-page-description"><SiteText text="Jelajahi koleksi dan temukan pilihan yang sesuai dengan ruang Anda." /></p></header>
      <CatalogSearch key={`${filters.search}:${filters.category}`} label="Cari produk" search={filters.search} pending={pending}
        filter={{ label: "Kategori", value: filters.category, options: data.categories }}
        onApply={(search, category) => startTransition(() => router.push(`/products?${productParams({ ...filters, search, category, page: 1 })}`, { scroll: false }))} />
      <p role="status" className="text-sm text-muted"><SiteText text={pending || query.isFetching ? "Memperbarui koleksi…" : `${data.total} produk ditemukan`} /></p>
      {query.error && <div role="alert" className="space-y-3 text-sm text-destructive"><p><SiteText text={query.error.message} /></p><SiteButton type="button" onClick={() => query.refetch()} className="underline"><SiteText text={"Coba kembali"} /></SiteButton></div>}
      {data.items.length === 0 && <div className="public-panel px-6 py-16 text-center"><h2 className="text-xl font-medium"><SiteText text={"Belum ada produk pada halaman ini."} /></h2><p className="mt-3 text-muted"><SiteText text={"Coba pencarian atau kategori lain."} /></p><Link href="/products" className="mt-4 inline-block underline"><SiteText text={"Lihat semua produk"} /></Link></div>}
      <div aria-busy={pending || query.isFetching} className="grid grid-cols-2 gap-x-4 gap-y-12 pt-6 lg:grid-cols-4 lg:gap-x-7">
        {data.items.map((product) => <Link key={product.slug} href={`/products/${product.slug}`} className="public-card group min-w-0">
          {product.images.length > 0 ? <Image src={`/api/products/${product.slug}/images/${product.images[0].id}`} alt={product.images[0].alt || product.name} width={640} height={640} unoptimized className="aspect-square w-full bg-arusa-linen/40 object-cover transition-opacity group-hover:opacity-85" /> : <div className="flex aspect-square items-center justify-center bg-arusa-linen/40 px-3 text-center text-sm text-muted"><SiteText text="Gambar segera hadir" /></div>}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3"><h2 className="arusa-product-title">{product.name}</h2><ProductPrice price={product.price} discount={product.discount} /></div>
          <p className="mt-2 text-xs text-muted">{product.category}</p>
          {product.summary && <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{product.summary}</p>}
        </Link>)}
      </div>
      <Pagination label="Halaman produk" page={filters.page} totalPages={Math.ceil(data.total / data.pageSize)}
        href={href} disabled={pending || query.isPlaceholderData} />
    </div>
  );
};

export { ProductCatalog };
