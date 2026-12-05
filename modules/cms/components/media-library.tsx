import Image from "next/image";
import { useState } from "react";
import type { CmsMedia } from "../types";

const MediaLibrary = ({ media, driver, onUpload, onArchive }: { driver: "LOCAL" | "S3"; media: CmsMedia[]; onUpload: (file: File) => void; onArchive: (id: string) => void }) => {
  const [query, setQuery] = useState("");
  const visible = media.filter((asset) => asset.label.toLowerCase().includes(query.toLowerCase()));
  return (
    <section className="space-y-6" aria-label="Pustaka media">
      <div className="cms-panel flex flex-wrap items-center justify-between gap-6 p-6"><div><span className="cms-badge mb-3">{driver === "S3" ? "Tujuan upload: object storage" : "Tujuan upload: lokal"}</span><h2 className="font-arusa-display text-2xl">Tambahkan sudut pandang baru.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-cms-muted">JPEG, PNG, WebP, AVIF: maksimal 20 MiB / 24 MP.<br />MP4: maksimal 50 MiB / 60 detik. Alt text diatur pada konten yang memakai gambar.</p></div><label className="cms-button cursor-pointer focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-cms-accent">+ Upload media<input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onUpload(file); }} /></label></div>
      <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-sm text-cms-muted">{visible.length} file dalam pustaka</p><label className="w-full sm:w-64"><span className="sr-only">Cari media</span><input type="search" className="cms-input" placeholder="Cari nama file…" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{visible.map((asset) => <figure key={asset.id} className="cms-panel min-w-0 overflow-hidden"><div className={`flex aspect-[4/3] items-center justify-center ${asset.mimeType === "image/svg+xml" ? "bg-cms-ink" : "bg-cms-soft"}`}>{asset.kind === "IMAGE" ? <Image src={`/api/media/${asset.id}`} width={280} height={210} unoptimized alt={asset.label} className="h-full w-full object-contain p-3" /> : <video src={`/api/media/${asset.id}`} preload="none" controls className="max-h-52 w-full" />}</div><figcaption className="space-y-3 p-4"><p className="truncate text-sm" title={asset.label}>{asset.label}</p><div className="flex flex-wrap justify-between gap-2 text-xs text-cms-muted"><span>{asset.width} × {asset.height} · {asset.kind.toLowerCase()}</span><button type="button" className="underline underline-offset-4" onClick={() => onArchive(asset.id)}>Arsipkan</button></div></figcaption></figure>)}</div>
      {visible.length === 0 && <p className="cms-panel p-10 text-center text-cms-muted">Tidak ada media yang sesuai pencarian.</p>}
    </section>
  );
};
export { MediaLibrary };
