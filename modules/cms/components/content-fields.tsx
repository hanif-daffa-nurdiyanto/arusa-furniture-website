"use client";

import { ArrowIcon } from "@/shared/ui/arrow-icon";

import Image from "next/image";
import { useId } from "react";
import type { CmsDocument, CmsMedia, Json } from "../types";

const inputClass = "cms-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-accent";
const fieldLabels: Record<string, string> = {
  name: "Nama product", title: "Judul", description: "Deskripsi", excerpt: "Ringkasan", body: "Isi story", Paragraph: "Paragraf", Content: "Konten", Item: "Item",
  image: "Gambar", images: "Gambar section", desktop: "Desktop", mobile: "Mobile", heading: "Judul", text: "Teks", italic: "Huruf miring", price: "Harga", label: "Label", amountMinor: "Nominal dalam unit terkecil (contoh: sen)", currency: "Kode mata uang (contoh: USD)",
  sections: "Section halaman", section: "Konten section", enabled: "Tampilkan di website", id: "ID section / tujuan navigasi", sectionId: "ID section tujuan", cta: "Tombol aksi", target: "Tujuan", eyebrow: "Teks pengantar",
  productRefs: "Product terpilih", productRef: "Product", featuredStoryRef: "Story utama", storyRefs: "Story lainnya", lookbookRef: "Lookbook", metadata: "Informasi koleksi", value: "Nilai", navigation: "Navigasi", footerGroups: "Kelompok footer", links: "Tautan", logos: "Logo", header: "Header", footer: "Footer",
  alt: "Deskripsi gambar (alt text)", decorative: "Gambar dekoratif tanpa informasi", crop: "Crop gambar (0–1)", x: "Posisi X", y: "Posisi Y", width: "Lebar", height: "Tinggi", video: "Video", poster: "Poster video", background: "Gambar latar",
};
const labelOf = (value: string) => fieldLabels[value] ?? value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").replace(/^./, (letter) => letter.toUpperCase());
type ContentFieldsProps = { value: Json; onChange: (value: Json) => void; label: string; documents: CmsDocument[]; media: CmsMedia[]; path?: string };

const ContentFields = ({ value, onChange, label, documents, media, path = "content" }: ContentFieldsProps) => {
  const id = useId();
  const shared = { documents, media };
  if (Array.isArray(value)) {
    const isSections = label === "sections";
    const addItem = () => {
      let item: Json = "";
      if (/Refs$/.test(label)) {
        const kind = label.toLowerCase().includes("product") ? "PRODUCT" : "STORY";
        const choice = documents.find((doc) => doc.kind === kind && doc.draftRevisionId && !value.some((entry) => typeof entry === "object" && entry && !Array.isArray(entry) && entry.documentId === doc.id));
        item = { documentId: choice?.id ?? "", revisionId: choice?.draftRevisionId ?? "" };
      } else if (label === "heading") item = { text: "", italic: false };
      else if (label === "metadata") item = { label: "", value: "" };
      else if (label === "navigation" || label === "links") item = { label: "", target: { kind: "section", sectionId: "home" } };
      else if (label === "footerGroups") item = { title: "", links: [] };
      onChange([...value, item]);
    };
    return (
      <fieldset className="min-w-0 space-y-4 rounded-arusa-button border border-arusa-oyster p-2 sm:p-4">
        <legend className="px-2 text-arusa-label uppercase">{labelOf(label)}</legend>
        {value.map((item, index) => (
          <div key={`${path}-${index}`} className="min-w-0 space-y-3 border-b border-arusa-oyster pb-4 last:border-b-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-auto text-arusa-label uppercase">{isSections && item !== null && typeof item === "object" && !Array.isArray(item) ? labelOf(String(item.type)) : `${labelOf(label)} ${index + 1}`}</span>
              <button type="button" disabled={index === 0} className="rounded border border-arusa-oyster px-3 py-1 disabled:opacity-30" aria-label={`Move ${label} ${index + 1} up`} onClick={() => { const copy = [...value]; [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; onChange(copy); }}><ArrowIcon direction="up" /></button>
              <button type="button" disabled={index === value.length - 1} className="rounded border border-arusa-oyster px-3 py-1 disabled:opacity-30" aria-label={`Move ${label} ${index + 1} down`} onClick={() => { const copy = [...value]; [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]; onChange(copy); }}><ArrowIcon direction="down" /></button>
              {!isSections && <button type="button" className="px-2 underline" onClick={() => onChange(value.filter((_, position) => position !== index))}>Hapus</button>}
            </div>
            {isSections && item !== null && typeof item === "object" && !Array.isArray(item) && <label className="flex items-center gap-3"><input type="checkbox" checked={Boolean(item.enabled)} onChange={(event) => onChange(value.map((entry, position) => position === index ? { ...item, enabled: event.target.checked } : entry))} />Tampilkan di website</label>}
            <details open={!isSections} className="space-y-4"><summary className="cursor-pointer py-2 underline">Edit {isSections ? "section" : "detail"}</summary>
              <ContentFields {...shared} value={item} label={isSections ? "section" : label === "body" ? "Paragraph" : "Item"} path={`${path}.${index}`} onChange={(next) => onChange(value.map((entry, position) => position === index ? next : entry))} />
            </details>
          </div>
        ))}
        {!isSections && <button type="button" className="rounded-arusa-button border border-arusa-oyster px-4 py-2" onClick={addItem}>Tambah {labelOf(label)}</button>}
      </fieldset>
    );
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, Json>;
    const set = (key: string, next: Json) => onChange({ ...record, [key]: next });
    if ("documentId" in record && "revisionId" in record) {
      const kind = /product/i.test(path) ? "PRODUCT" : /lookbook/i.test(path) ? "LOOKBOOK" : "STORY";
      const choices = documents.filter((doc) => doc.kind === kind && doc.draftRevisionId);
      const selected = choices.find((doc) => doc.id === record.documentId);
      const stale = selected && selected.draftRevisionId !== record.revisionId;
      return <div className="space-y-2"><label htmlFor={id} className="block text-arusa-label uppercase">{labelOf(label)} / {kind.toLowerCase()}</label><select id={id} value={String(record.revisionId)} className={inputClass} onChange={(event) => { const doc = choices.find((item) => item.draftRevisionId === event.target.value); if (doc) onChange({ documentId: doc.id, revisionId: doc.draftRevisionId! }); }}><option value="">Pilih konten tersimpan</option>{stale && <option value={String(record.revisionId)}>{selected.slug} · revisi lama terpilih</option>}{choices.map((doc) => <option key={doc.id} value={doc.draftRevisionId!}>{doc.slug} · revisi {doc.draftRevision?.revisionNumber}{!doc.draftRevision?.copyReviewed && " · perlu diperiksa"}</option>)}</select>{stale && <p className="text-arusa-label">Ada draft yang lebih baru. Pilih revisi terbaru bila ingin menampilkannya pada halaman ini.</p>}</div>;
    }
    if ("mediaId" in record) {
      const image = "decorative" in record;
      const choices = media.filter((item) => item.kind === (image ? "IMAGE" : "VIDEO"));
      const selected = media.find((item) => item.id === record.mediaId);
      return (
        <fieldset className="min-w-0 space-y-4 rounded-arusa-button border border-arusa-oyster p-2 sm:p-4">
          <legend className="px-2 text-arusa-label uppercase">{labelOf(label)}</legend>
          <label className="block space-y-2"><span>Pilih {image ? "gambar" : "video"}</span><select value={String(record.mediaId)} className={inputClass} onChange={(event) => set("mediaId", event.target.value)}><option value="">Pilih media</option>{choices.map((asset) => <option key={asset.id} value={asset.id}>{asset.label}</option>)}</select></label>
          {selected && image && <Image src={`/api/media/${selected.id}`} alt="Preview media terpilih" width={240} height={160} unoptimized className={`h-40 w-auto max-w-full object-contain ${selected.mimeType === "image/svg+xml" ? "rounded-lg bg-cms-ink p-3" : ""}`} />}
          {selected && !image && <video src={`/api/media/${selected.id}`} controls preload="metadata" className="max-h-48 max-w-full" />}
          {Object.entries(record).filter(([key]) => key !== "mediaId" && !(key === "alt" && record.decorative === true)).map(([key, child]) => <ContentFields key={key} {...shared} value={child} label={key} path={`${path}.${key}`} onChange={(next) => key === "decorative" && next === true ? onChange({ ...record, decorative: true, alt: "" }) : set(key, next)} />)}
          {!image && !record.poster && <button type="button" className="underline" disabled={!media.some((asset) => asset.kind === "IMAGE")} onClick={() => { const mediaId = media.find((asset) => asset.kind === "IMAGE")!.id; const usage = { mediaId, alt: "", decorative: true }; set("poster", { desktop: usage, mobile: usage }); }}>Tambahkan poster video</button>}
          {!image && Boolean(record.poster) && <button type="button" className="underline" onClick={() => { const next = { ...record }; delete next.poster; onChange(next); }}>Hapus poster</button>}
          {image && !record.crop && <button type="button" className="underline" onClick={() => set("crop", { x: 0, y: 0, width: 1, height: 1 })}>Atur crop gambar</button>}
          {Boolean(record.crop) && <button type="button" className="underline" onClick={() => { const next = { ...record }; delete next.crop; onChange(next); }}>Gunakan crop default</button>}
        </fieldset>
      );
    }
    const kindChoices = record.kind === "display" || record.kind === "money" ? ["display", "money"] : ["section", "external", "brand-story"].includes(String(record.kind)) ? ["section", "external", "brand-story"] : null;
    return (
      <fieldset className="min-w-0 space-y-4 rounded-arusa-button border border-arusa-oyster p-2 sm:p-4">
        <legend className="px-2 text-arusa-label uppercase">{labelOf(label)}</legend>
        {kindChoices && <label className="block space-y-2"><span>Format</span><select value={String(record.kind)} className={inputClass} onChange={(event) => { const kind = event.target.value; onChange(kind === "money" ? { kind, amountMinor: 0, currency: "" } : kind === "display" ? { kind, label: "" } : kind === "section" ? { kind, sectionId: "home" } : kind === "external" ? { kind, url: "https://" } : { kind }); }}>{kindChoices.map((choice) => <option key={choice} value={choice}>{labelOf(choice)}</option>)}</select></label>}
        {Object.entries(record).filter(([key]) => !["schemaVersion", "type", "mode"].includes(key) && !(key === "kind" && kindChoices)).map(([key, child]) => <ContentFields key={key} {...shared} value={child} label={key} path={`${path}.${key}`} onChange={(next) => set(key, next)} />)}
      </fieldset>
    );
  }
  if (typeof value === "boolean") return <label className="flex items-center gap-3"><input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} className="size-4 accent-arusa-stormy" />{label === "enabled" ? "Tampilkan di website" : labelOf(label)}</label>;
  if (typeof value === "number") return <label className="block space-y-2"><span>{labelOf(label)}</span><input type="number" step="any" value={value} className={inputClass} onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))} /></label>;
  if (label === "schemaVersion") return null;
  const fixed = ["type", "mode"].includes(label);
  const long = /description|excerpt|paragraph|body/i.test(label) || String(value ?? "").length > 100;
  return <div className="space-y-2"><label htmlFor={id} className="block text-arusa-label uppercase">{labelOf(label)}</label>{long ? <textarea id={id} value={String(value ?? "")} rows={4} className={inputClass} onChange={(event) => onChange(event.target.value)} /> : <input id={id} value={String(value ?? "")} readOnly={fixed} className={inputClass} onChange={(event) => onChange(event.target.value)} />}</div>;
};

export { ContentFields, inputClass };
