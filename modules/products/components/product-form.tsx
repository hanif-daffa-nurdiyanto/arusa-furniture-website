"use client";

import { DiscardDraftButton } from "@/shared/ui/cms/discard-draft-button";
import { translate } from "@/shared/site/translate";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput, SiteDiv } from "@/shared/site/localized-elements";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { ExternalLink, FilePenLine, Send, ImagePlus } from "lucide-react";
import { CmsButton, cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { RichTextEditor } from "@/shared/rich-text/rich-text-editor";
import { toRichDocument, richDocumentSignature } from "@/shared/rich-text/document";
import type { RichDocument } from "@/shared/rich-text/types";
import { MediaPicker } from "@/modules/library/client";
import type { Product, ProductImage, ProductInput } from "../types";
import { parseProductInput, ProductError } from "../lib/product-validation";
import { ProductRequestError } from "../lib/product-api";
import { useSaveProduct } from "../hooks/use-products";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";

const fromProduct = (product?: Product): ProductInput => ({
  price: product?.price ?? null, discount: product?.discount ?? 0, name: product?.name || "", slug: product?.slug || "", summary: product?.summary || "",
  description: toRichDocument(product?.description ?? ""), category: product?.category || "", status: product?.status || "DRAFT",
  mediaIds: product?.images.map((image) => image.id) || [], ...(product && { version: product.version }),
});

const ProductForm = ({ product }: { product?: Product }) => {
  const router = useRouter();
  const { settings } = useSiteSettings();
  const instanceId = useId();
  const fieldId = (key: string) => `${instanceId}-${key}`;
  const [published, setPublished] = useState(product?.published || null);
  const [baseline, setBaseline] = useState(() => fromProduct(product));
  const [draft, setDraft] = useState(() => fromProduct(product));
  const [images, setImages] = useState<ProductImage[]>(product?.images || []);
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [tab, setTab] = useState("content");
  const [revision, setRevision] = useState(0);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const savedId = product?.id;
  const save = useSaveProduct(savedId);
  const payload = { ...draft, mediaIds: images.map((image) => image.id) };
  const signature = (value: ProductInput) => JSON.stringify({ ...value, description: richDocumentSignature(value.description) });
  const dirty = signature(payload) !== signature(baseline);
  useUnsavedChanges(dirty);

  const change = (key: "name" | "slug" | "summary" | "category", value: string) => {
    setMessage("");
    setFields((previous) => ({ ...previous, [key]: "" }));
    setDraft((previous) => ({ ...previous, [key]: value }));
  };
  const selectCover = (image: ProductImage) => {
    if (images.length >= 12 && !images.some((item) => item.id === image.id)) {
      setFields((previous) => ({ ...previous, mediaIds: "Pilih maksimal 12 gambar berbeda dari library." })); return;
    }
    setImages((previous) => [image, ...previous.filter((item) => item.id !== image.id)]);
    setMessage(""); setFields((previous) => ({ ...previous, mediaIds: "" }));
  };
  const moveImage = (index: number, direction: number) => setImages((previous) => {
    const result = [...previous];
    [result[index], result[index + direction]] = [result[index + direction], result[index]];
    return result;
  });

  const saveProductWithStatus = async (status: ProductInput["status"], restore = false) => {
    if (save.isPending || (status === "DRAFT" && !dirty)) return;
    setFields({}); setMessage("");
    const values = restore && published ? { ...published, version: draft.version } : payload;
    try {
      const input = parseProductInput({ ...values, status }, !!savedId);
      const saved = await save.mutateAsync(input);
      if (!savedId) {
        setRevision((value) => value + 1); setDraft(fromProduct()); setBaseline(fromProduct()); setImages([]); setSlugTouched(false); setMessage(""); save.reset();
        router.replace(`/cms/products/${saved.id}`);
        return;
      }
      setPublished(saved.published || null);
      setDraft(fromProduct(saved)); setBaseline(fromProduct(saved)); setImages(saved.images); setRevision((value) => value + 1);
      setMessage(status === "PUBLISHED" ? "Produk berhasil dipublikasikan." : "Draft berhasil disimpan.");
    } catch (error) {
      if (error instanceof ProductError || error instanceof ProductRequestError) {
        setFields(error.fields); setMessage(error.message);
        if (error.fields.name || error.fields.slug || error.fields.description) setTab("content");
        if (error.fields.mediaIds) setTab("media");
      } else { setMessage("Produk gagal disimpan. Silakan coba kembali."); }
    }
  };

  return (
    <form noValidate className="cms-editor" onSubmit={(event) => {
      event.preventDefault();
      void saveProductWithStatus("DRAFT");
    }}>
      <CmsPageHeader title={savedId ? "Edit Produk" : "Tambah Produk"} backHref="/cms/products">
        {published && (dirty || baseline.status === "DRAFT") && <DiscardDraftButton disabled={save.isPending} onDiscard={() => void saveProductWithStatus("PUBLISHED", true)} />}
        {savedId && baseline.status === "PUBLISHED" ? <Link href={`/products/${baseline.slug}`} target="_blank" rel="noopener noreferrer" className={cmsButtonClass("outline")}><ExternalLink size={16} /><SiteText text={"Lihat Detail"} /></Link> : <CmsButton variant="outline" disabled><ExternalLink size={16} /><SiteText text={"Lihat Detail"} /></CmsButton>}
        {dirty && <CmsButton type="submit" variant="outline" disabled={save.isPending}><FilePenLine size={16} /><SiteText text={save.isPending && save.variables?.status === "DRAFT" ? "Saving draft..." : "Save as Draft"} /></CmsButton>}
        <CmsButton disabled={save.isPending || (!dirty && baseline.status === "PUBLISHED")} onClick={() => void saveProductWithStatus("PUBLISHED")}><Send size={16} /><SiteText text={save.isPending && save.variables?.status === "PUBLISHED" ? "Publishing..." : "Publish"} /></CmsButton>
      </CmsPageHeader>
      {(message || (save.error instanceof ProductRequestError && save.error.status === 409)) && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {message && <p role={save.isError || Object.values(fields).some(Boolean) ? "alert" : "status"} className="text-sm"><SiteText text={message} /></p>}
        {save.error instanceof ProductRequestError && save.error.status === 409 && <SiteButton type="button" onClick={() => window.location.reload()} className="text-sm underline"><SiteText text={"Muat ulang editor"} /></SiteButton>}
      </div>}
      <div className="cms-editor-grid grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="cms-panel min-w-0 p-6">
          <SiteDiv role="tablist" aria-label="Bagian editor produk" className="mb-6 flex gap-4 border-b border-border">
            {[{ id: "content", label: "Konten" }, { id: "media", label: `Galeri (${images.length})` }].map(({ id, label }) => (
              <SiteButton key={id} id={fieldId(`tab-${id}`)} role="tab" type="button" aria-selected={tab === id} aria-controls={fieldId(`panel-${id}`)} tabIndex={tab === id ? 0 : -1}
                onKeyDown={(event) => {
                  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                  event.preventDefault();
                  const next = event.key === "Home" ? "content" : event.key === "End" ? "media" : tab === "content" ? "media" : "content";
                  setTab(next); document.getElementById(fieldId(`tab-${next}`))?.focus();
                }}
                onClick={() => setTab(id)} className={`border-b-2 px-3 py-3 text-sm ${tab === id ? "border-primary" : "border-transparent text-muted"}`}><SiteText text={label} /></SiteButton>
            ))}
          </SiteDiv>
          <div id={fieldId("panel-content")} role="tabpanel" aria-labelledby={fieldId("tab-content")} hidden={tab !== "content"} className="space-y-5">
            {([{ key: "name", label: "Nama produk", max: 160 }, { key: "slug", label: "Slug", max: 160 }] as const).map(({ key, label, max }) => (
              <div key={key}>
                <label htmlFor={fieldId(key)} className="mb-2 block text-sm leading-none font-medium"><SiteText text={label} /> *</label>
                <SiteInput id={fieldId(key)} value={draft[key]} maxLength={max} required disabled={save.isPending} aria-invalid={!!fields[key]}
                  aria-describedby={fields[key] ? fieldId(`error-${key}`) : undefined}
                  className="w-full border border-border bg-background px-4 py-3" onChange={(event) => {
                    const value = event.target.value;
                    change(key, value);
                    if (key === "slug") setSlugTouched(true);
                    if (key === "name" && !slugTouched) setDraft((previous) => ({ ...previous, slug: value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 160).replace(/-$/, "") }));
                  }} />
                {fields[key] && <p id={fieldId(`error-${key}`)} className="mt-2 text-sm text-destructive"><SiteText text={fields[key]} /></p>}
              </div>
            ))}
            <div>
              <RichTextEditor key={revision} label="Deskripsi" value={draft.description} disabled={save.isPending}
                onChange={(description: RichDocument) => {
                  setMessage(""); setFields((previous) => ({ ...previous, description: "" }));
                  setDraft((previous) => ({ ...previous, description }));
                }} />
              {fields.description && <p id={fieldId("error-description")} className="mt-2 text-sm text-destructive"><SiteText text={fields.description} /></p>}
            </div>
          </div>
          <div id={fieldId("panel-media")} role="tabpanel" aria-labelledby={fieldId("tab-media")} hidden={tab !== "media"}>
            <p className="mb-4 text-sm text-muted"><SiteText text={"Gambar pertama menjadi cover. Pilih maksimal 12 gambar."} /></p>
            <MediaPicker disabled={save.isPending || images.length >= 12} onSelect={(media) => setImages((previous) => previous.some((item) => item.id === media.id) ? previous : [...previous, { id: media.id, name: media.name, alt: media.alt }])} />
            {fields.mediaIds && <p role="alert" className="mt-3 text-sm text-destructive"><SiteText text={fields.mediaIds} /></p>}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {images.map((image, index) => (
                <div key={image.id} className="min-w-0 border border-border p-3">
                  <Image src={`/api/library-media/${image.id}/content`} alt={image.alt} width={400} height={300} unoptimized className="aspect-4/3 w-full object-cover" />
                  <p className="mt-2 truncate text-sm">{index + 1}. {image.name}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm">
                    {index > 0 && <SiteButton type="button" disabled={save.isPending} onClick={() => selectCover(image)} className="underline"><SiteText text="Jadikan cover" /></SiteButton>}
                    <SiteButton type="button" disabled={index === 0 || save.isPending} onClick={() => moveImage(index, -1)} className="underline disabled:opacity-40" aria-label={`Majukan ${image.name}`}><SiteText text={"Maju"} /></SiteButton>
                    <SiteButton type="button" disabled={index === images.length - 1 || save.isPending} onClick={() => moveImage(index, 1)} className="underline disabled:opacity-40" aria-label={`Mundurkan ${image.name}`}><SiteText text={"Mundur"} /></SiteButton>
                    <SiteButton type="button" disabled={save.isPending} onClick={() => setImages((previous) => previous.filter((item) => item.id !== image.id))} className="text-destructive underline"><SiteText text={"Lepaskan"} /></SiteButton>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <aside className="cms-panel space-y-4 p-6 lg:sticky lg:top-24" aria-labelledby={fieldId("cover-heading")}>
          <h2 id={fieldId("cover-heading")} className="text-lg font-semibold"><SiteText text="Cover" /></h2>
          {images[0] ? <Image src={`/api/library-media/${images[0].id}/content`} alt={images[0].alt} width={800} height={600} unoptimized className="aspect-4/3 w-full rounded-lg object-cover" /> : <div className="flex aspect-4/3 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-background text-muted"><ImagePlus size={28} aria-hidden="true" /><p className="text-xs"><SiteText text="Belum ada cover" /></p></div>}
          <MediaPicker disabled={save.isPending} label={images.length > 0 ? "Ganti cover" : "Pilih cover"} onSelect={(media) => selectCover({ id: media.id, alt: media.alt, name: media.name })} />
          {images.length > 1 && <div><p className="mb-2 text-xs text-muted"><SiteText text="Pilih cover dari galeri" /></p><div className="grid grid-cols-3 gap-2">{images.map((image, index) => <SiteButton key={image.id} type="button" disabled={save.isPending} aria-label={`${translate("Jadikan cover", settings.language)}: ${image.name}`} title={image.name} aria-pressed={index === 0} onClick={() => selectCover(image)} className={`overflow-hidden rounded-md border-2 ${index === 0 ? "border-primary" : "border-transparent hover:border-input"}`}><Image src={`/api/library-media/${image.id}/content`} alt={image.alt} width={160} height={120} unoptimized className="aspect-4/3 w-full object-cover" /></SiteButton>)}</div></div>}
          {fields.mediaIds && <p role="alert" className="text-sm text-destructive"><SiteText text={fields.mediaIds} /></p>}
          {settings.marketplaceEnabled && <div className="space-y-4 border-t border-border pt-4">
            <div><label htmlFor={fieldId("price")} className="mb-2 block text-sm font-medium"><SiteText text="Harga" /> ({settings.currency})</label><SiteInput id={fieldId("price")} type="number" min="0" max="2000000000" step="1" value={draft.price ?? ""} disabled={save.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, price: event.target.value === "" ? null : Number(event.target.value) }))} aria-invalid={!!fields.price} />{fields.price && <p role="alert" className="mt-2 text-sm text-destructive"><SiteText text={fields.price} /></p>}</div>
            <div><label htmlFor={fieldId("discount")} className="mb-2 block text-sm font-medium"><SiteText text="Diskon (%)" /></label><SiteInput id={fieldId("discount")} type="number" min="0" max="100" step="1" value={draft.discount ?? 0} disabled={save.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, discount: Number(event.target.value) }))} aria-invalid={!!fields.discount} />{fields.discount && <p role="alert" className="mt-2 text-sm text-destructive"><SiteText text={fields.discount} /></p>}</div>
          </div>}
          <div className="space-y-4 border-t border-border pt-4">
            <label id={fieldId("category-label")} htmlFor={fieldId("category")} className="block text-sm font-semibold"><SiteText text={"Kategori *"} /></label>
            <SiteInput id={fieldId("category")} value={draft.category} maxLength={100} required disabled={save.isPending}
              onChange={(event) => change("category", event.target.value)} aria-invalid={!!fields.category}
              aria-describedby={fields.category ? fieldId("error-category") : undefined} placeholder="Kategori produk" />
            {fields.category && <p id={fieldId("error-category")} className="text-sm text-destructive"><SiteText text={fields.category} /></p>}
          </div>
        </aside>
      </div>
    </form>
  );
};

export { ProductForm };
