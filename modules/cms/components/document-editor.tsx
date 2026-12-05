
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import type { CmsDocument, Json, Workspace } from "../types";
import { ContentFields } from "./content-fields";
import { documentTitle } from "./content-collection";
import { HomeSettingsEditor } from "./home-settings-editor";
import { SiteSettingsEditor } from "./site-settings-editor";

const DocumentEditor = ({ document, payload, workspace, version, reviewed, dirty, onChange, onReview, onSave, onArchive, onBack }: { document: CmsDocument; payload: Json; workspace: Workspace; version: number; reviewed: boolean; dirty: boolean; onChange: (value: Json) => void; onReview: (value: boolean) => void; onSave: () => void; onArchive: () => void; onBack?: () => void }) => {
  const homeSettings = document.kind === "HOME";
  const siteSettings = document.kind === "SITE";
  const collection = ["PRODUCT", "STORY", "LOOKBOOK"].includes(document.kind);
  const record = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : null;
  const fields = record ? Object.entries(record).filter(([key]) => key !== "schemaVersion") : [];
  const mediaFields = fields.filter(([key]) => key === "image");
  const textFields = fields.filter(([key]) => key !== "image");
  const shared = { documents: workspace.documents, media: workspace.media };
  return (
    <section className="space-y-6" aria-labelledby="editor-title">
      {onBack && <button type="button" onClick={onBack} className="text-sm text-cms-accent"><ArrowIcon direction="left" /> Kembali ke daftar</button>}
      <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="mb-2 text-xs tracking-widest text-cms-muted uppercase">{siteSettings ? "Pengaturan global" : homeSettings ? "Landing page" : `${document.kind} / ${document.slug}`}</p><h2 id="editor-title" className="font-arusa-display text-3xl">{siteSettings ? "Pengaturan bersama website" : homeSettings ? "Konten landing page" : documentTitle(document)}</h2></div><span className="cms-badge">{dirty ? "Perubahan belum disimpan" : `Draft tersimpan · versi ${version}`}</span></div>
      <div className={`grid items-start gap-6 ${!homeSettings ? "xl:grid-cols-[minmax(0,1fr)_300px]" : ""}`}>
        <div className="cms-panel min-w-0 space-y-6 p-5 sm:p-7">{!siteSettings && !homeSettings && <div className="border-b border-cms-line pb-5"><h3 className="font-medium">{collection ? "Detail konten" : "Konten & susunan"}</h3><p className="mt-1 text-sm text-cms-muted">Perubahan disimpan sebagai draft sebelum dipublikasikan.</p></div>}
          {homeSettings ? <HomeSettingsEditor payload={payload} workspace={workspace} onChange={onChange} /> : siteSettings ? <SiteSettingsEditor payload={payload} workspace={workspace} onChange={onChange} /> : record ? (collection ? textFields : fields).map(([key, value]) => <ContentFields key={key} {...shared} label={key} path={`content.${key}`} value={value} onChange={(next) => onChange({ ...record, [key]: next })} />) : <ContentFields {...shared} label="Content" value={payload} onChange={onChange} />}
        </div>
        <aside className="min-w-0 space-y-5">
          {collection && record && mediaFields.map(([key, value]) => <div key={key} className="cms-panel p-4"><h3 className="mb-4 font-medium">Gambar {document.kind === "STORY" ? "story" : "koleksi"}</h3><ContentFields {...shared} label={key} path={`content.${key}`} value={value} onChange={(next) => onChange({ ...record, [key]: next })} /></div>)}
          <div className="cms-panel space-y-4 p-5"><h3 className="font-medium">Pemeriksaan konten</h3><label className="flex items-start gap-3 text-sm leading-6"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-cms-accent" checked={reviewed} onChange={(event) => onReview(event.target.checked)} /><span>{siteSettings ? "Saya sudah memeriksa nama website, logo, tujuan tautan, footer, dan SEO." : homeSettings ? "Saya sudah memeriksa semua bagian landing page, gambar, pilihan konten, dan tujuan tombolnya." : "Saya sudah memeriksa teks, gambar, label, dan harga pada draft ini."}</span></label><p className="text-xs leading-5 text-cms-muted">Setiap perubahan konten memerlukan pemeriksaan ulang.</p></div>
          {siteSettings && <div className="rounded-xl border border-cms-line p-5 text-sm leading-6 text-cms-muted"><p className="font-medium text-cms-ink">Berlaku untuk seluruh website</p><p className="mt-2">Pengaturan ini dipakai bersama oleh halaman website. Untuk isi section, buka Halaman utama.</p><p className="mt-3">Simpan draft, lalu buka Preview & publish saat siap menerbitkan.</p></div>}
          {collection && <div className="rounded-xl border border-cms-line p-5 text-sm leading-6 text-cms-muted">Sesudah disimpan, pilih revisi terbaru di Halaman utama atau Lookbook yang memakai konten ini.</div>}
        </aside>
      </div>
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cms-line bg-white p-4 shadow-lg"><p className="text-sm text-cms-muted">{dirty ? "Simpan perubahan Anda sebelum berpindah halaman." : "Draft ini belum mengubah website publik."}</p><div className="flex gap-3">{collection && <button type="button" className="cms-button-secondary text-red-800" onClick={onArchive}>Arsipkan</button>}<button type="button" className="cms-button" onClick={onSave}>{homeSettings ? "Simpan semua tab" : "Simpan draft"} <ArrowIcon /></button></div></div>
    </section>
  );
};
export { DocumentEditor };
