"use client";

import Image from "next/image";
import { ProductCard } from "@/modules/catalog";
import { ArusaHeading } from "@/shared/ui";
import type { Snapshot } from "@/modules/content/server/compile";

type RecordData = Record<string, unknown>;
const asRecord = (value: unknown) => (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as RecordData;
const headingText = (value: unknown) => Array.isArray(value) ? value.map((part, index) => asRecord(part).italic ? <em key={index}>{String(asRecord(part).text ?? "")}</em> : <span key={index}>{String(asRecord(part).text ?? "")}</span>) : String(value ?? "");
const PreviewImage = ({ value }: { value: unknown }) => {
  const object = asRecord(value); const desktop = asRecord(object.desktop ?? object); const mobile = asRecord(object.mobile ?? desktop);
  const image = (data: RecordData, className: string) => {
    if (typeof data.src !== "string") return null;
    const crop = asRecord(data.crop);
    if (typeof crop.width === "number" && typeof crop.height === "number") {
      const ratio = Number(data.width) * crop.width / (Number(data.height) * crop.height);
      const width = Math.min(400, Number(data.width) * crop.width, 384 * ratio);
      return <div className={`relative max-w-full overflow-hidden ${className}`} style={{ width, aspectRatio: ratio }}><Image src={data.src} fill alt={String(data.alt ?? "")} unoptimized style={{ width: `${100 / crop.width}%`, height: `${100 / crop.height}%`, left: `${-100 * Number(crop.x) / crop.width}%`, top: `${-100 * Number(crop.y) / crop.height}%`, right: "auto", bottom: "auto", maxWidth: "none" }} /></div>;
    }
    return <Image src={data.src} width={Number(data.width)} height={Number(data.height)} alt={String(data.alt ?? "")} unoptimized className={`h-auto max-h-96 w-auto max-w-full object-contain ${className}`} />;
  };
  return <div className="flex justify-center">{image(desktop, "hidden md:block")}{image(mobile, "md:hidden")}</div>;
};
const PreviewAction = ({ value, intro }: { value: unknown; intro?: RecordData }) => {
  const action = asRecord(value); const target = asRecord(action.target);
  if (target.kind === "brand-story") return <details className="space-y-4"><summary className="cursor-pointer text-arusa-label uppercase underline">{String(action.label)}</summary><p>{String(intro?.description ?? "")}</p></details>;
  return <a href={target.kind === "section" ? `#preview-${target.sectionId}` : String(target.url)} className="inline-block rounded-arusa-button border border-current px-4 py-2 text-arusa-label uppercase underline-offset-4 hover:underline">{String(action.label)}</a>;
};
const DraftPreview = ({ snapshot }: { snapshot: Snapshot }) => {
  const products = (ids: unknown) => (Array.isArray(ids) ? ids : []).flatMap((id) => {
    const product = snapshot.products.find((item) => item.id === id); if (!product) return [];
    const price = asRecord(product.price); const image = asRecord(product.image);
    const priceLabel = price.kind === "money" ? new Intl.NumberFormat("en", { style: "currency", currency: String(price.currency) }).format(Number(price.amountMinor) / 10 ** new Intl.NumberFormat("en", { style: "currency", currency: String(price.currency) }).resolvedOptions().maximumFractionDigits!) : String(price.label ?? "");
    return [<ProductCard key={String(product.id)} unoptimized product={{ id: `preview-${product.id}`, name: String(product.name), priceLabel, image: { src: String(image.src), alt: String(image.alt ?? "") } }} />];
  });
  const intro = snapshot.home.sections.find((section) => section.type === "intro")?.data;
  return (
    <section aria-labelledby="draft-preview-title" className="space-y-9 border-t border-arusa-oyster pt-9">
      <div className="space-y-3"><ArusaHeading size="small" id="draft-preview-title">Draft content preview</ArusaHeading><p>Review the saved text, images and section order below. This is a content preview; final website layout is reviewed separately.</p></div>
      <div className="space-y-12 bg-arusa-white">
        <div className="bg-arusa-slate p-4"><PreviewImage value={asRecord(snapshot.site.logos).header} /></div>
        <nav aria-label="Preview navigation" className="flex flex-wrap gap-3">{(snapshot.site.navigation as unknown[]).map((action, index) => <PreviewAction key={index} value={action} intro={intro} />)}</nav>
        {snapshot.home.sections.map((section) => {
          const data = section.data;
          const book = snapshot.lookbooks.find((item) => item.id === data.lookbookId);
          const storyIds = [data.featuredStoryId, ...(Array.isArray(data.storyIds) ? data.storyIds : [])];
          return (
            <section key={section.id} id={`preview-${section.id}`} className="space-y-6 rounded-arusa-button border border-arusa-oyster p-4 sm:p-9">
              <p className="text-arusa-label uppercase">{section.type.replace(/-/g, " ")}</p>
              {Boolean(data.heading || data.title) && <ArusaHeading size="small">{headingText(data.heading ?? data.title)}</ArusaHeading>}
              {typeof data.eyebrow === "string" && <p className="text-arusa-label uppercase">{data.eyebrow}</p>}
              {typeof data.description === "string" && <p className="max-w-3xl text-arusa-body">{data.description}</p>}
              {section.type === "hero" && <video src={String(asRecord(data.video).src)} controls preload="metadata" className="max-h-96 w-full" />}
              {data.image !== undefined && <PreviewImage value={data.image} />}
              {data.background !== undefined && <PreviewImage value={data.background} />}
              {data.images !== undefined && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{Object.entries(asRecord(data.images)).map(([name, value]) => <figure key={name} className="space-y-2"><PreviewImage value={value} /><figcaption className="text-arusa-label">{name.replace(/-/g, " ")}</figcaption></figure>)}</div>}
              {data.productIds !== undefined && <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{products(data.productIds)}</div>}
              {data.productId !== undefined && <div className="grid max-w-sm">{products([data.productId])}</div>}
              {book && <div className="space-y-6"><ArusaHeading size="small">{String(book.title)}</ArusaHeading><p>{String(book.description)}</p><PreviewImage value={book.image} /><dl>{(book.metadata as Array<{ label: string; value: string }>).map((item) => <div key={item.label} className="flex flex-wrap justify-between gap-4 border-b border-arusa-oyster py-2"><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl><div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{products(book.productIds)}</div></div>}
              {section.type === "stories" && <div className="grid gap-9 sm:grid-cols-2">{storyIds.map((id) => snapshot.stories.find((item) => item.id === id)).filter((story) => story !== undefined).map((story) => <article key={String(story.id)} className="space-y-4"><PreviewImage value={story.image} /><ArusaHeading as="h3" size="small">{String(story.title)}</ArusaHeading><p>{String(story.excerpt)}</p><details className="space-y-3"><summary className="cursor-pointer underline">Read story body</summary>{(story.body as string[]).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</details></article>)}</div>}
              {data.cta !== undefined && <PreviewAction value={data.cta} intro={intro} />}
              {section.type === "newsletter" && <p className="text-arusa-label">Newsletter is in demo mode. No email will be saved or sent.</p>}
            </section>
          );
        })}
        <div className="space-y-9 bg-arusa-slate p-4 text-arusa-white"><div className="grid gap-6 sm:grid-cols-2">{(snapshot.site.footerGroups as Array<{ title: string; links: unknown[] }>).map((group) => <nav key={group.title} className="space-y-4"><h3>{group.title}</h3><div className="flex flex-wrap gap-3">{group.links.map((action, index) => <PreviewAction key={index} value={action} intro={intro} />)}</div></nav>)}</div><PreviewImage value={asRecord(snapshot.site.logos).footer} /></div>
      </div>
    </section>
  );
};

export { DraftPreview };
