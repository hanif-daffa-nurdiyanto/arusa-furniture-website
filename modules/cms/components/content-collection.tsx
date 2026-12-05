
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import Image from "next/image";
import { useState } from "react";
import type { CmsDocument, Json } from "../types";
import { CmsIcon } from "./cms-icon";

const documentTitle = (document: CmsDocument) => {
  const payload = document.draftRevision?.payload as Record<string, Json> | undefined;
  return String(payload?.name || payload?.title || document.slug);
};
const coverId = (value: unknown): string | undefined => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const record = value as Record<string, unknown>;
  if (typeof record.mediaId === "string") return record.mediaId;
  return coverId(record.desktop);
};
const ContentCollection = ({ documents, kind, onChoose, onCreate }: { documents: CmsDocument[]; kind: string; onChoose: (document: CmsDocument) => void; onCreate: () => void }) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const noun = kind === "PRODUCT" ? "product" : kind === "STORY" ? "story" : "lookbook";
  const visible = documents.filter((doc) => `${documentTitle(doc)} ${doc.slug}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || (filter === "reviewed" ? doc.draftRevision?.copyReviewed : !doc.draftRevision?.copyReviewed)));
  return (
    <section className="space-y-6" aria-label={`Daftar ${noun}`}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cms-line pb-5">
        <div className="flex gap-1 rounded-lg bg-cms-soft p-1 text-sm">{[["all", "Semua"], ["reviewed", "Sudah diperiksa"], ["draft", "Perlu diperiksa"]].map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`rounded-md px-3 py-2 ${filter === id ? "bg-white shadow-sm" : "text-cms-muted"}`}>{label}</button>)}</div>
        <label className="relative w-full sm:w-64"><span className="sr-only">Cari {noun}</span><input type="search" placeholder={`Cari ${noun}…`} value={query} onChange={(event) => setQuery(event.target.value)} className="cms-input" /></label>
      </div>
      <p className="text-sm text-cms-muted">{visible.length} {noun} · Status menunjukkan pemeriksaan draft, bukan status publikasi.</p>
      <div className={`grid gap-5 ${kind === "STORY" ? "xl:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
        {visible.map((document) => {
          const payload = document.draftRevision?.payload as Record<string, Json> | undefined;
          const mediaId = coverId(payload?.image);
          return <button type="button" key={document.id} onClick={() => onChoose(document)} className="group overflow-hidden rounded-xl border border-cms-line bg-white text-left transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cms-accent">
            <div className={`relative flex items-center justify-center overflow-hidden bg-cms-soft ${kind === "STORY" ? "aspect-[16/9]" : "aspect-[4/3]"}`}>{mediaId ? <Image src={`/api/media/${mediaId}`} alt="" fill unoptimized sizes="(max-width: 640px) 100vw, 33vw" className={`transition-transform duration-300 group-hover:scale-105 ${kind === "PRODUCT" ? "object-contain p-6" : "object-cover"}`} /> : <CmsIcon name={kind === "STORY" ? "stories" : "products"} className="size-12 text-cms-muted" />}</div>
            <div className="space-y-3 p-5"><span className={`cms-badge ${document.draftRevision?.copyReviewed ? "cms-badge-ready" : ""}`}>{document.draftRevision?.copyReviewed ? "Sudah diperiksa" : "Perlu diperiksa"}</span><h2 className="font-arusa-display text-2xl leading-tight">{documentTitle(document)}</h2>{kind === "STORY" && <p className="line-clamp-2 text-sm leading-6 text-cms-muted">{String(payload?.excerpt || "Lengkapi cerita dan gambar editorial Anda.")}</p>}<div className="flex items-center justify-between gap-2 border-t border-cms-line pt-4 text-xs text-cms-muted"><span className="truncate">/{document.slug}</span><span className="shrink-0 text-cms-accent">Edit {noun} <ArrowIcon /></span></div></div>
          </button>;
        })}
        {visible.length === 0 && <div className="col-span-full rounded-xl border border-dashed border-cms-line p-12 text-center"><h2 className="font-arusa-display text-2xl">Belum ada {noun} yang sesuai</h2><p className="mt-3 text-sm text-cms-muted">Ubah pencarian atau tambahkan konten baru.</p><button type="button" className="cms-button mt-6" onClick={onCreate}>+ Tambah {noun}</button></div>}
      </div>
    </section>
  );
};
export { ContentCollection, documentTitle };
