"use client";

import { useId } from "react";
import type { ContentPayload } from "@/modules/content/contracts";
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import type { Json, Workspace } from "../types";
import { HomeReferenceField } from "./home-reference-field";
import { MediaPicker } from "./media-picker";

type LookbookPayload = Extract<ContentPayload, { metadata: unknown }>;
type LookbookImage = LookbookPayload["image"]["desktop"];

const singleImage = (image: LookbookImage): LookbookImage => ({ mediaId: image.mediaId, alt: image.alt, decorative: image.decorative });
const normalizeLookbook = (payload: Json): Json => {
  const value = payload as LookbookPayload;
  const image = singleImage(value.image.desktop);
  return { ...value, image: { desktop: image, mobile: { ...image } } } as Json;
};

const LookbookEditor = ({ payload, workspace, onChange }: { payload: Json; workspace: Workspace; onChange: (value: Json) => void }) => {
  const id = useId();
  const value = payload as LookbookPayload;
  const image = singleImage(value.image.desktop);
  const update = (next: Partial<LookbookPayload>) => onChange(normalizeLookbook({ ...value, ...next } as Json));
  const updateImage = (next: Partial<LookbookImage>) => {
    const updated = { ...image, ...next };
    update({ image: { desktop: updated, mobile: { ...updated } } });
  };
  const moveMetadata = (index: number, step: number) => {
    const metadata = [...value.metadata];
    [metadata[index], metadata[index + step]] = [metadata[index + step], metadata[index]];
    update({ metadata });
  };
  return (
    <div className="cms-editor-grid grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="cms-panel min-w-0 space-y-7 p-6">
        <label htmlFor={`${id}-title`} className="block space-y-2 text-sm"><span>Judul *</span><input id={`${id}-title`} className="cms-input" value={value.title} maxLength={160} required onChange={(event) => update({ title: event.target.value })} /></label>
        <label htmlFor={`${id}-description`} className="block space-y-2 text-sm"><span>Deskripsi *</span><textarea id={`${id}-description`} className="cms-input" value={value.description} maxLength={2000} rows={5} required onChange={(event) => update({ description: event.target.value })} /></label>
        <section aria-labelledby={`${id}-metadata`} className="space-y-4 border-t border-cms-line pt-6">
          <h2 id={`${id}-metadata`} className="text-xl">Informasi koleksi</h2>
          {value.metadata.map((item, index) => <div key={index} className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 space-y-2 text-sm"><span>Label</span><input className="cms-input" value={item.label} maxLength={160} placeholder="Contoh: Material" onChange={(event) => update({ metadata: value.metadata.map((row, position) => position === index ? { ...row, label: event.target.value } : row) })} /></label>
            <label className="min-w-0 flex-1 space-y-2 text-sm"><span>Isi</span><input className="cms-input" value={item.value} maxLength={2000} placeholder="Contoh: Solid oak" onChange={(event) => update({ metadata: value.metadata.map((row, position) => position === index ? { ...row, value: event.target.value } : row) })} /></label>
            <div className="flex items-center gap-2"><button type="button" className="cms-button-secondary" disabled={index === 0} aria-label={`Naikkan informasi ${index + 1}`} onClick={() => moveMetadata(index, -1)}><ArrowIcon direction="up" /></button><button type="button" className="cms-button-secondary" disabled={index === value.metadata.length - 1} aria-label={`Turunkan informasi ${index + 1}`} onClick={() => moveMetadata(index, 1)}><ArrowIcon direction="down" /></button><button type="button" className="px-2 py-3 text-sm text-red-800 underline" aria-label={`Hapus informasi ${index + 1}`} onClick={() => update({ metadata: value.metadata.filter((_, position) => position !== index) })}>Hapus</button></div>
          </div>)}
          <button type="button" className="cms-button-secondary" disabled={value.metadata.length >= 20} onClick={() => update({ metadata: [...value.metadata, { label: "", value: "" }] })}>Tambah informasi</button>
        </section>
        <section aria-labelledby={`${id}-products`} className="space-y-4 border-t border-cms-line pt-6">
          <h2 id={`${id}-products`} className="text-xl">Produk</h2>
          <HomeReferenceField value={value.productRefs} kind="PRODUCT" multiple workspace={workspace} onChange={(productRefs) => update({ productRefs: productRefs as LookbookPayload["productRefs"] })} />
        </section>
      </div>
      <aside className="cms-panel min-w-0 space-y-5 p-6 lg:sticky lg:top-8" aria-labelledby={`${id}-image`}>
        <h2 id={`${id}-image`} className="text-xl">Gambar</h2>
        <MediaPicker media={workspace.media} kind="IMAGE" selectedId={image.mediaId} onSelect={(asset) => updateImage({ mediaId: asset.id, alt: image.decorative ? "" : image.alt || asset.label })} />
        {!image.decorative && <label htmlFor={`${id}-alt`} className="block space-y-2 text-sm"><span>Deskripsi gambar</span><input id={`${id}-alt`} className="cms-input" value={image.alt} maxLength={500} onChange={(event) => updateImage({ alt: event.target.value })} /></label>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 shrink-0 accent-cms-accent" checked={image.decorative} onChange={(event) => updateImage({ decorative: event.target.checked, alt: event.target.checked ? "" : image.alt })} />Gambar dekoratif</label>
      </aside>
    </div>
  );
};

export { LookbookEditor, normalizeLookbook };
