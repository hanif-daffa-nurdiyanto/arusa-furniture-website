import Link from "next/link";
import { notFound } from "next/navigation";
import { getHomeContent } from "@/modules/home/server/home-content";
import { ContentImage } from "@/shared/ui/content-image";
import { ProductCard } from "@/modules/catalog";
import { selectProducts } from "@/modules/home/content-adapter";

const publishedLookbooks = async () => {
  const state = await getHomeContent();
  if (state.status === "unavailable") throw new Error("Lookbooks are temporarily unavailable.");
  return state.content;
};
const LookbooksPage = async () => {
  const content = await publishedLookbooks();
  return (
    <div className="space-y-12">
      <header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / Lookbook</p><h1 className="arusa-page-title">Spaces to<br /><em>make your own.</em></h1><p className="arusa-page-description">Discover the pieces, materials and details behind our considered spaces.</p></header>
      <div className="grid gap-x-8 gap-y-16 md:grid-cols-2">{content.lookbooks.map((book) => <Link key={book.id} href={`/lookbooks/${book.slug}`} className="group space-y-6">
        <div className="relative aspect-4/3 overflow-hidden bg-arusa-linen"><ContentImage image={book.image.desktop} sizes="(min-width: 768px) 50vw, 100vw" className="transition-opacity group-hover:opacity-85" /></div>
        <h2 className="font-arusa-display text-4xl">{book.title}</h2><p className="max-w-lg text-sm leading-7 text-muted">{book.description}</p><span className="inline-block text-xs tracking-wider uppercase">Explore lookbook ↗</span>
      </Link>)}</div>
      {content.lookbooks.length === 0 && <p className="border-t border-border py-12 text-muted">Our next lookbook is on its way.</p>}
    </div>
  );
};
const LookbookDetailPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const content = await publishedLookbooks();
  const book = content.lookbooks.find((item) => item.slug === slug);
  if (!book) notFound();
  const products = selectProducts(book.productIds, content.products, content.site.locale);
  return (
    <article className="space-y-12">
      <Link href="/lookbooks" className="text-xs tracking-wider uppercase">← All lookbooks</Link>
      <header><p className="arusa-page-eyebrow">Arusa / Lookbook</p><h1 className="arusa-page-title">{book.title}</h1><p className="arusa-page-description">{book.description}</p></header>
      <div className="relative aspect-4/3 overflow-hidden md:aspect-16/9"><ContentImage image={book.image.desktop} sizes="100vw" /></div>
      {book.metadata.length > 0 && <dl className="grid gap-6 border-y border-border py-8 sm:grid-cols-2 lg:grid-cols-4">{book.metadata.map((item, index) => <div key={index}><dt className="text-xs tracking-wider text-muted uppercase">{item.label}</dt><dd className="mt-3 text-sm">{item.value}</dd></div>)}</dl>}
      <section className="space-y-8"><h2 className="font-arusa-display text-4xl">Pieces in this space</h2><div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div></section>
    </article>
  );
};

export { LookbooksPage, LookbookDetailPage };
