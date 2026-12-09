"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { PageSkeleton } from "@/shared/ui/page-skeleton";
import { useAdminProduct } from "../hooks/use-products";
import { ProductForm } from "./product-form";

const ProductEditor = ({ id }: { id: string }) => {
  const query = useAdminProduct(id);
  return (
    <>
      {query.isPending && <PageSkeleton />}
      {query.error && <div role="alert" className="space-y-4"><p><SiteText text={query.error.message} /></p><Link href="/cms/products" className="underline"><SiteText text={"Kembali ke daftar produk"} /></Link></div>}
      {query.data && <ProductForm key={id} product={query.data} />}
    </>
  );
};

export { ProductEditor };
