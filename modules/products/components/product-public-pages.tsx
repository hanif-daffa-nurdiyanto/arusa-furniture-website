import { SiteText } from "@/shared/site/site-text";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { ArrowLeft, Star } from "lucide-react";
import { RichTextContent } from "@/shared/rich-text/rich-text-content";
import { hasRichContent } from "@/shared/rich-text/document";
import { Pagination } from "@/shared/ui/pagination";
import { cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { notFound } from "next/navigation";
import type { ProductList, PublicProduct } from "../types";
import { parseProductFilters, ProductError } from "../lib/product-validation";
import { getPublicProduct, listProducts } from "../server/product-service";
import { ProductCatalog } from "./product-catalog";
import { ProductGallery } from "./product-gallery";
import { ProductPurchasePanel } from "./product-purchase-panel";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const toSearchParams = (value: Awaited<SearchParams>) => {
  const result = new URLSearchParams();
  Object.entries(value).forEach(([key, item]) => { if (typeof item === "string") result.set(key, item); });
  return result;
};

const ProductsPage = async ({ searchParams }: { searchParams: SearchParams }) => {
  let filters;
  try { filters = parseProductFilters(toSearchParams(await searchParams)); }
  catch (error) {
    if (!(error instanceof ProductError)) throw error;
    return <div className="space-y-4"><h1 className="text-3xl"><SiteText text={"Pencarian tidak valid"} /></h1><Link href="/products" className="underline"><SiteText text={"Kembali ke katalog"} /></Link></div>;
  }
  const initialData = await listProducts(filters) as ProductList<PublicProduct>;
  return <ProductCatalog filters={filters} initialData={initialData} />;
};

const ProductDetailPage = async ({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SearchParams }) => {
  const { slug } = await params;
  const search = await searchParams;
  const page = Number(typeof search.reviewPage === "string" ? search.reviewPage : 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) notFound();
  const product = await getPublicProduct(slug, page);
  if (!product) notFound();
  return (
    <article className="space-y-14">
      <Link href="/products" className={cmsButtonClass("ghost")}><ArrowLeft size={16} aria-hidden="true" /><SiteText text={"Kembali ke katalog"} /></Link>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <ProductGallery key={`gallery-${product.slug}`} slug={product.slug} name={product.name} images={product.images} />
        <ProductPurchasePanel key={`purchase-${product.slug}`} name={product.name} category={product.category} summary={product.summary} slug={product.slug} price={product.price} discount={product.discount} />
      </div>
      <section aria-labelledby={`details-${slug}`} className="border-t border-border pt-8">
        <h2 id={`details-${slug}`} className="font-arusa-display text-3xl sm:text-4xl"><SiteText text={"Detail produk"} /></h2>
        {hasRichContent(product.description)
          ? <div className="mt-5 whitespace-pre-wrap"><RichTextContent content={product.description} /></div>
          : <p className="mt-4 text-sm text-muted"><SiteText text={"Detail produk belum tersedia."} /></p>}
      </section>
      <section aria-labelledby={`reviews-${slug}`} className="border-t border-border pt-8">
        <h2 id={`reviews-${slug}`} className="font-arusa-display text-3xl sm:text-4xl"><SiteText text={"Review ("} />{product.reviewTotal})</h2>
        {product.averageRating !== null && <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Star size={16} className="fill-primary text-primary" aria-hidden="true" /><SiteText text={"Rating rata-rata "} />{product.averageRating.toFixed(1)}<SiteText text={" dari 5"} /></p>}
        {product.reviews.length === 0 && <p className="mt-6 text-muted"><SiteText text={"Belum ada review pada halaman ini."} /></p>}
        <div className="mt-6 grid gap-4">{product.reviews.map((review) => <div key={review.id} className="border-b border-border py-6"><div className="flex flex-wrap justify-between gap-3"><h3 className="font-medium">{review.reviewerName}</h3><span className="text-sm text-primary">{review.rating}/5</span></div><p className="mt-3 text-sm leading-7 whitespace-pre-wrap text-muted">{review.content}</p><p className="mt-4 text-xs text-muted">{review.createdAt.slice(0, 10)}</p></div>)}</div>
        <Pagination label="Halaman review" className="mt-6" page={page} totalPages={Math.ceil(product.reviewTotal / 10)}
          href={(next) => `/products/${slug}?reviewPage=${next}#reviews-${slug}`} scroll />
      </section>
    </article>
  );
};

export { ProductsPage, ProductDetailPage };
