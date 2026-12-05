"use client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import type { CmsMedia } from "../types";
import { useMediaUpload } from "./media-upload-context";

const MediaPicker = ({ media, kind, selectedId, onSelect }: { media: CmsMedia[]; kind: "IMAGE" | "VIDEO"; selectedId: string; onSelect: (asset: CmsMedia) => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const dialogUploadInput = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const service = useMediaUpload();
  const selected = media.find((asset) => asset.id === selectedId);
  const noun = kind === "IMAGE" ? "gambar" : "video";
  const available = media.filter((asset) => asset.kind === kind && asset.label.toLowerCase().includes(query.toLowerCase()));
  const choose = (asset: CmsMedia) => { onSelect(asset); setError(""); dialog.current?.close(); };
  const upload = async (file: File) => {
    if (!service || service.busy || uploading) return;
    setUploading(true); setError("");
    try { choose(await service.upload(file, kind)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Upload gagal. Silakan coba lagi."); }
    finally { setUploading(false); }
  };
  const thumbnail = (asset: CmsMedia, large = false) => asset.kind === "IMAGE" ? <Image src={`/api/media/${asset.id}`} alt={large ? asset.label : ""} width={large ? 480 : 180} height={large ? 240 : 120} unoptimized className={`${large ? "h-48" : "h-28"} w-full object-contain p-3 ${asset.mimeType === "image/svg+xml" ? "bg-cms-ink" : "bg-cms-soft"}`} /> : <video src={`/api/media/${asset.id}`} preload="metadata" controls={large} muted={!large} className={`${large ? "h-48" : "h-28"} w-full bg-cms-soft object-contain`} />;
  return (
    <div className="space-y-3">
      {selected ? <div className="overflow-hidden rounded-lg border border-cms-line">{thumbnail(selected, true)}<p className="truncate bg-white px-3 py-2 text-xs text-cms-muted" title={selected.label}>{selected.label}</p></div> : <div className="rounded-lg border border-dashed border-cms-line bg-cms-soft p-7 text-center text-sm text-cms-muted">Belum ada {noun} yang dipilih.</div>}
      <div className="flex flex-wrap gap-2"><button type="button" className="cms-button" disabled={!service || service.busy || uploading} onClick={() => uploadInput.current?.click()}>{uploading ? "Mengupload…" : `+ Upload ${noun}`}</button><button type="button" className="cms-button-secondary" disabled={service?.busy || uploading} onClick={() => { setQuery(""); setError(""); dialog.current?.showModal(); }}>Pilih dari pustaka</button></div>
      <input ref={uploadInput} type="file" aria-label={`Upload ${noun}`} className="sr-only" tabIndex={-1} accept={kind === "IMAGE" ? "image/jpeg,image/png,image/webp,image/avif" : "video/mp4"} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void upload(file); }} />
      <p className="text-xs leading-5 text-cms-muted">{kind === "IMAGE" ? "JPEG, PNG, WebP, AVIF · maks. 20 MiB / 24 MP. Upload langsung memilih gambar baru untuk field ini." : "MP4 · maks. 50 MiB / 60 detik."}</p>
      {uploading && <p role="status" className="text-sm text-cms-accent">Memverifikasi dan mengupload {noun}…</p>}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <dialog ref={dialog} aria-labelledby={titleId} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-xl border border-cms-line bg-cms-paper p-5 text-cms-ink backdrop:bg-cms-ink/60 sm:p-7" onCancel={(event) => { if (uploading) event.preventDefault(); }}>
        <div className="space-y-5"><div className="flex items-center justify-between gap-4"><div><h2 id={titleId} className="font-arusa-display text-2xl">Pilih {noun} dari pustaka</h2><p className="mt-1 text-sm text-cms-muted">Klik thumbnail untuk memakai {noun} yang sudah diupload.</p></div><button type="button" autoFocus className="cms-button-secondary" disabled={uploading} onClick={() => dialog.current?.close()}>Tutup</button></div>
          <div className="flex flex-wrap gap-3"><label className="min-w-0 flex-1"><span className="sr-only">Cari {noun}</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Cari ${noun}…`} className="cms-input" /></label><button type="button" className="cms-button" disabled={!service || service.busy || uploading} onClick={() => dialogUploadInput.current?.click()}>+ Upload baru</button></div>
          <input ref={dialogUploadInput} type="file" aria-label={`Upload ${noun} baru ke pustaka`} className="sr-only" tabIndex={-1} accept={kind === "IMAGE" ? "image/jpeg,image/png,image/webp,image/avif" : "video/mp4"} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void upload(file); }} />
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          {uploading && <p role="status" className="text-sm">Mengupload {noun}…</p>}
          <p className="text-xs text-cms-muted">{available.length} {noun} tersedia</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{available.map((asset) => <button key={asset.id} type="button" aria-pressed={selectedId === asset.id} disabled={uploading || service?.busy} onClick={() => choose(asset)} className={`min-w-0 overflow-hidden rounded-lg border-2 bg-white text-left ${selectedId === asset.id ? "border-cms-accent" : "border-transparent hover:border-cms-line"}`}>{thumbnail(asset)}<span className="block truncate px-3 pt-3 text-xs" title={asset.label}>{asset.label}</span><span className="block px-3 py-2 text-[10px] text-cms-muted">{selectedId === asset.id ? "✓ Dipilih · " : ""}{asset.width} × {asset.height}</span></button>)}</div>
          {available.length === 0 && <p className="rounded-lg border border-dashed border-cms-line p-8 text-center text-sm text-cms-muted">Tidak ada {noun} yang sesuai. Upload baru atau ubah pencarian.</p>}
        </div>
      </dialog>
    </div>
  );
};
export { MediaPicker };
