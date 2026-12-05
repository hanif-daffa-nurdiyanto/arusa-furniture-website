"use client";

import { ArrowIcon } from "@/shared/ui/arrow-icon";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Workspace, CmsDocument, CmsMedia, Json } from "../types";
import { cmsSections, sectionHref, type CmsSection } from "../navigation";
import { CmsIcon } from "./cms-icon";
import { ContentCollection } from "./content-collection";
import { DocumentEditor } from "./document-editor";
import { MediaLibrary } from "./media-library";
import { MediaUploadProvider } from "./media-upload-context";
import { PublishingPanel, type ContentPreview } from "./publishing-panel";
import { WorkspaceOverview } from "./workspace-overview";

const emptyPayload = (kind: string, workspace: Workspace): Json => {
  const mediaId = workspace.media.find((item) => item.kind === "IMAGE")?.id ?? "";
  const image = { mediaId, alt: "", decorative: false };
  if (kind === "PRODUCT") return { schemaVersion: 1, name: "", description: "", price: { kind: "display", label: "" }, image };
  if (kind === "STORY") return { schemaVersion: 1, title: "", excerpt: "", body: [], image: { desktop: image, mobile: image } };
  return { schemaVersion: 1, title: "", description: "", image: { desktop: image, mobile: image }, metadata: [], productRefs: [] };
};
const request = async (path: string, method = "GET", body?: unknown) => {
  const response = await fetch(`/api/admin/cms${path}`, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const data = await response.json().catch(() => ({ error: "Request gagal. Muat ulang dan coba kembali." }));
  if (!response.ok) throw new Error([data.error, ...(data.issues ?? []).slice(0, 8).map((issue: { path: string; message: string }) => `${issue.path}: ${issue.message}`)].join("\n"));
  return data;
};

const CmsWorkspace = ({ section = "overview", adminName, accountActions }: { section?: CmsSection; adminName: string; accountActions: ReactNode }) => {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [payload, setPayload] = useState<Json | null>(null);
  const [editVersion, setEditVersion] = useState(0);
  const [reviewed, setReviewed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [preview, setPreview] = useState<ContentPreview | null>(null);
  const currentSection = cmsSections.find((item) => item.id === section)!;
  const kind = "kind" in currentSection ? currentSection.kind : undefined;
  const collection = kind && ["PRODUCT", "STORY", "LOOKBOOK"].includes(kind);
  const choose = useCallback((document: CmsDocument, data: Workspace) => {
    setSelectedId(document.id); setEditVersion(document.version);
    setPayload((document.draftRevision?.payload as Json | undefined) ?? emptyPayload(document.kind, data));
    setReviewed(document.draftRevision?.copyReviewed ?? false); setDirty(false); setPreview(null); setError(""); setCreating(false);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/cms", { signal: controller.signal, cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error("Konten tidak dapat dimuat. Coba masuk kembali atau muat ulang."); return response.json() as Promise<Workspace>; }).then((data) => {
      setWorkspace(data);
      if (kind === "HOME" || kind === "SITE") { const doc = data.documents.find((item) => item.kind === kind); if (doc) choose(doc, data); }
    }).catch((cause) => { if (!controller.signal.aborted) setError(cause.message); });
    return () => controller.abort();
  }, [choose, kind]);
  useEffect(() => {
    if (!dirty) return;
    const preventUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", preventUnload);
    return () => window.removeEventListener("beforeunload", preventUnload);
  }, [dirty]);
  const canLeave = () => !pending && (!dirty || window.confirm("Tinggalkan perubahan yang belum disimpan?"));
  const refresh = async (selectId?: string, preserveEdit = false) => {
    const data = await request("") as Workspace; setWorkspace(data);
    const selected = data.documents.find((doc) => doc.id === (selectId ?? selectedId));
    if (selected && !preserveEdit) choose(selected, data);
    if (!selected && !preserveEdit) { setSelectedId(""); setPayload(null); setDirty(false); setPreview(null); }
    return data;
  };
  const perform = async (operation: () => Promise<void>) => {
    if (pending) return;
    setPending(true); setError(""); setMessage("");
    try { await operation(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Operasi gagal. Silakan coba kembali."); }
    finally { setPending(false); }
  };
  const uploadToLibrary = async (file: File, kind?: "IMAGE" | "VIDEO"): Promise<CmsMedia> => {
    if (pending) throw new Error("Tunggu operasi yang sedang berjalan.");
    setPending(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/cms/media", { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream", "x-file-name": encodeURIComponent(file.name), ...(kind ? { "x-media-kind": kind } : {}) }, body: file });
      const data = await response.json().catch(() => ({ error: "Upload gagal. Silakan coba lagi." }));
      if (!response.ok || !data.asset) throw new Error(data.error || "Media tidak dapat dimuat setelah upload.");
      const asset = data.asset as CmsMedia;
      setWorkspace((current) => current && ({ ...current, media: [asset, ...current.media.filter((item) => item.id !== asset.id)] }));
      setMessage(kind ? "Media berhasil diupload dan dipilih. Simpan draft untuk menyimpan pemakaiannya pada konten." : "Media berhasil diupload ke pustaka. Pilih media ini di editor untuk memakainya pada konten.");
      return asset;
    } finally { setPending(false); }
  };
  const selected = workspace?.documents.find((doc) => doc.id === selectedId);
  const selection = workspace && { siteRevisionId: workspace.documents.find((doc) => doc.kind === "SITE")?.draftRevisionId ?? "", homeRevisionId: workspace.documents.find((doc) => doc.kind === "HOME")?.draftRevisionId ?? "", expectedSiteVersion: workspace.site.version };
  const save = () => { void perform(async () => { await request(`/documents/${selectedId}`, "PUT", { payload, copyReviewed: reviewed, expectedVersion: editVersion }); await refresh(); setMessage("Draft berhasil disimpan. Versi website yang terbit belum berubah."); }); };
  const backToList = () => { if (!canLeave()) return; setSelectedId(""); setPayload(null); setDirty(false); setError(""); setMessage(""); };

  return (
    <div className="cms-admin min-h-screen bg-cms-paper font-arusa-body text-cms-ink">
      <a href="#cms-main" className="sr-only z-50 rounded bg-white p-4 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Langsung ke konten</a>
      <aside className="border-b border-white/10 bg-cms-ink text-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-60 lg:flex-col">
        <Link href="/admin" onNavigate={(event) => { if (!canLeave()) event.preventDefault(); }} className="block px-7 py-7"><span className="font-arusa-display text-4xl tracking-tight">arusa<span className="text-[#c5ab8f]">.</span></span><span className="mt-2 block text-[10px] tracking-[0.26em] text-white/45 uppercase">Content studio</span></Link>
        <p className="hidden px-7 pb-4 text-[10px] tracking-widest text-white/35 uppercase lg:block">Workspace</p>
        <nav aria-label="Navigasi admin" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-y-auto lg:px-4">{cmsSections.map((item) => <Link key={item.id} href={sectionHref(item.id)} onNavigate={(event) => { if (!canLeave()) event.preventDefault(); }} aria-current={section === item.id ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${section === item.id ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}><CmsIcon name={item.icon} /><span>{item.label}</span>{section === item.id && <span className="ml-auto hidden size-1.5 rounded-full bg-[#ceb193] lg:block" />}</Link>)}</nav>
        <div className="mt-auto hidden p-5 lg:block"><div className="rounded-lg border border-white/10 p-4"><p className="text-xs text-white/50">Made for considered living.</p><Link href="/" target="_blank" className="mt-3 block text-sm text-[#d9c6af]">Lihat website <ArrowIcon /></Link></div></div>
      </aside>
      <div className="lg:ml-60">
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-cms-line bg-cms-surface px-5 py-4 sm:px-9"><p className="text-xs text-cms-muted">Arusa <span className="mx-3 text-cms-line">/</span><span className="text-cms-ink">{currentSection.label}</span></p><div className="flex items-center gap-4"><span className="hidden text-sm text-cms-muted sm:block">{adminName}</span><div onClickCapture={(event) => { if (!canLeave()) { event.preventDefault(); event.stopPropagation(); } }}>{accountActions}</div></div></header>
        <main id="cms-main" className="mx-auto max-w-350 space-y-8 px-5 py-8 sm:px-9 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-6"><div><p className="mb-3 text-[10px] tracking-[0.22em] text-cms-accent uppercase">Arusa content studio / {currentSection.label}</p><h1 className="max-w-3xl font-arusa-display text-4xl leading-tight tracking-tight sm:text-5xl">{currentSection.title}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-cms-muted">{currentSection.description}</p></div>{collection && !selected && <button type="button" disabled={pending || !workspace} className="cms-button" onClick={() => { setCreating(!creating); setNewSlug(""); }}>+ Tambah {kind!.toLowerCase()}</button>}</div>
          {message && <p role="status" className="rounded-lg border border-[#cbd9cd] bg-[#edf4ee] p-4 text-sm text-[#36583d]">{message}</p>}
          {error && <p role="alert" className="whitespace-pre-wrap rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
          {pending && <p role="status" className="text-sm text-cms-muted">Memproses…</p>}
          {!workspace && <div className="cms-panel p-10"><p role="status" className="text-cms-muted">{error ? "Konten belum tersedia." : "Memuat workspace…"}</p>{error && <button type="button" className="cms-button-secondary mt-4" onClick={() => window.location.reload()}>Muat ulang</button>}</div>}
          {workspace && <MediaUploadProvider upload={uploadToLibrary} busy={pending}><fieldset disabled={pending} className="min-w-0 space-y-7 disabled:opacity-60">
            {creating && collection && <form className="cms-panel space-y-4 p-6" onSubmit={(event) => { event.preventDefault(); void perform(async () => { const created = await request("/documents", "POST", { kind, slug: newSlug }); await refresh(created.id); setMessage("Konten baru dibuat. Lengkapi detail dan simpan draft."); }); }}><div className="flex items-center justify-between"><h2 className="font-arusa-display text-2xl">{kind!.toLowerCase()} baru</h2><button type="button" className="text-sm underline" onClick={() => setCreating(false)}>Batal</button></div><label className="block space-y-2 text-sm"><span>Slug / alamat konten</span><input autoFocus value={newSlug} onChange={(event) => setNewSlug(event.target.value)} placeholder="contoh: native-light-chair" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} className="cms-input" /></label><p className="text-xs text-cms-muted">Gunakan huruf kecil, angka, dan tanda hubung. Slug dipakai sebagai alamat tetap konten.</p><button type="submit" className="cms-button">Buat {kind!.toLowerCase()} <ArrowIcon /></button></form>}
            {section === "overview" && <WorkspaceOverview workspace={workspace} />}
            {collection && !selected && <ContentCollection documents={workspace.documents.filter((doc) => doc.kind === kind)} kind={kind!} onChoose={(doc) => { if (canLeave()) choose(doc, workspace); }} onCreate={() => setCreating(true)} />}
            {selected && payload !== null && <DocumentEditor document={selected} payload={payload} workspace={workspace} version={editVersion} reviewed={reviewed} dirty={dirty} onChange={(next) => { setPayload(next); setDirty(true); setReviewed(false); setPreview(null); }} onReview={(next) => { setReviewed(next); setDirty(true); setPreview(null); }} onSave={save} onBack={collection ? backToList : undefined} onArchive={() => { if (!window.confirm("Arsipkan konten ini? Referensi yang masih dipakai harus dihapus terlebih dahulu.")) return; void perform(async () => { await request(`/documents/${selected.id}`, "DELETE", { expectedVersion: editVersion }); await refresh(); setMessage("Konten berhasil diarsipkan."); }); }} />}
            {section === "media" && <MediaLibrary media={workspace.media} driver={workspace.storage.driver} onUpload={(file) => { void uploadToLibrary(file).catch((cause) => setError(cause instanceof Error ? cause.message : "Upload gagal.")); }} onArchive={(id) => { if (!window.confirm("Arsipkan media yang tidak terpakai? Media yang dirujuk oleh revisi akan tetap dilindungi.")) return; void perform(async () => { await request(`/media/${id}`, "DELETE"); await refresh(undefined, true); setMessage("Media berhasil diarsipkan."); }); }} />}
            {section === "publish" && selection && <PublishingPanel workspace={workspace} preview={preview} onPreview={() => { void perform(async () => { setPreview(null); setPreview(await request("/preview", "POST", selection)); setMessage("Preview draft tersimpan siap diperiksa."); }); }} onPublish={() => { if (!preview || !window.confirm("Terbitkan versi konten yang sudah diperiksa ini?")) return; void perform(async () => { await request("/publish", "POST", preview.selection); await refresh(undefined, true); setPreview(null); setMessage("Versi konten diterbitkan. Muat ulang website untuk melihat versi terbaru."); }); }} onRestore={(releaseId) => { if (!window.confirm("Pulihkan versi konten ini? Draft yang ada akan tetap disimpan.")) return; void perform(async () => { await request("/rollback", "POST", { releaseId, expectedSiteVersion: workspace.site.version }); await refresh(undefined, true); setPreview(null); setMessage("Versi konten berhasil dipulihkan."); }); }} />}
          </fieldset></MediaUploadProvider>}
          <footer className="border-t border-cms-line pt-6 text-xs text-cms-muted">Arusa content studio <span className="mx-2">·</span> Thoughtfully arranged.</footer>
        </main>
      </div>
    </div>
  );
};

export { CmsWorkspace };
