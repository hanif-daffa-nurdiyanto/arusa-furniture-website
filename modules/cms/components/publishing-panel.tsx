
import { ArrowIcon } from "@/shared/ui/arrow-icon";
import { useState } from "react";
import type { Snapshot } from "@/modules/content/server/compile";
import type { Workspace } from "../types";
import { DraftPreview } from "./draft-preview";

type Selection = { siteRevisionId: string; homeRevisionId: string; expectedSiteVersion: number };
type ContentPreview = { preview: Snapshot; selection: Selection };
const PublishingPanel = ({ workspace, preview, onPreview, onPublish, onRestore }: { workspace: Workspace; preview: ContentPreview | null; onPreview: () => void; onPublish: () => void; onRestore: (id: string) => void }) => {
  const [rollbackId, setRollbackId] = useState("");
  const unreviewed = workspace.documents.filter((doc) => !doc.draftRevision?.copyReviewed).length;
  const rootsReady = ["SITE", "HOME"].every((kind) => workspace.documents.some((doc) => doc.kind === kind && doc.draftRevisionId));
  return (
    <section className="space-y-6" aria-label="Preview dan publish">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]"><div className="cms-panel space-y-6 p-6 sm:p-8"><span className="cms-badge">{workspace.site.publishedReleaseId ? `Versi website ${workspace.site.version}` : "Belum ada versi terbit"}</span><h2 className="font-arusa-display text-3xl">Periksa. Preview. Publish.</h2><ol className="space-y-4 text-sm leading-6 text-cms-muted"><li><strong className="text-cms-ink">01 — Simpan & periksa konten.</strong><br />Semua revisi yang dirujuk harus sudah diperiksa. Pilih revisi product dan story terbaru pada halaman yang memakainya.</li><li><strong className="text-cms-ink">02 — Buat preview draft tersimpan.</strong><br />Preview memakai draft Halaman utama dan Pengaturan website, beserta konten yang keduanya rujuk.</li><li><strong className="text-cms-ink">03 — Terbitkan versi yang diperiksa.</strong><br />Publish tersedia setelah preview berhasil. Pemeriksaan server menentukan apakah versi siap diterbitkan.</li></ol><div className="flex flex-wrap gap-3"><button type="button" className="cms-button-secondary" disabled={!rootsReady} onClick={onPreview}>Buat preview</button><button type="button" className="cms-button" disabled={!preview} onClick={onPublish}>Publish versi ini <ArrowIcon /></button></div></div><aside className="space-y-5"><div className="rounded-xl bg-cms-ink p-6 text-white"><p className="text-xs tracking-widest text-white/60 uppercase">Pemeriksaan draft</p><p className="mt-4 font-arusa-display text-5xl">{unreviewed}</p><p className="mt-3 text-sm leading-6 text-white/75">dokumen belum diperiksa di workspace. Hanya dokumen yang dirujuk oleh versi terpilih yang menentukan kelayakan publish.</p></div><div className="rounded-xl border border-cms-line p-5 text-sm leading-6 text-cms-muted">Website membaca versi yang dipublikasikan. Simpan draft tidak mengubah website; publish atau pemulihan versi berlaku pada pemuatan halaman berikutnya.</div></aside></div>
      {preview && <div className="cms-panel space-y-4 p-5"><p className="text-sm text-cms-muted">Preview konten tersimpan · tampilan ini bukan simulasi layout website final.</p><DraftPreview snapshot={preview.preview} /></div>}
      <div className="cms-panel space-y-5 p-6"><div><h2 className="font-arusa-display text-2xl">Riwayat versi</h2><p className="mt-2 text-sm text-cms-muted">Pulihkan versi terdahulu tanpa mengganti draft yang sedang dikerjakan.</p></div>{workspace.releases.length > 0 ? <div className="flex flex-wrap items-end gap-3"><label className="min-w-0 flex-1 space-y-2 text-sm"><span>Pilih versi tersimpan</span><select value={rollbackId} className="cms-input" onChange={(event) => setRollbackId(event.target.value)}><option value="">Pilih versi</option>{workspace.releases.map((release) => <option key={release.id} value={release.id}>Versi {release.version} · {new Date(String(release.createdAt)).toLocaleDateString("id-ID")}</option>)}</select></label><button type="button" className="cms-button-secondary" disabled={!rollbackId} onClick={() => onRestore(rollbackId)}>Pulihkan versi</button></div> : <p className="rounded-lg bg-cms-soft p-4 text-sm text-cms-muted">Riwayat akan muncul setelah publikasi pertama.</p>}</div>
    </section>
  );
};
export { PublishingPanel };
export type { Selection, ContentPreview };
