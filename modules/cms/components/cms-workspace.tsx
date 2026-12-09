"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Workspace, CmsDocument, CmsMedia, Json } from "../types";
import { cmsSections, type CmsSection } from "../navigation";
import { ContentCollection } from "./content-collection";
import { normalizeLookbook } from "./lookbook-editor";
import { DocumentEditor } from "./document-editor";
import { MediaLibrary } from "./media-library";
import { MediaUploadProvider } from "./media-upload-context";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";

const emptyPayload = (kind: string): Json => {
  const image = { mediaId: "", alt: "", decorative: false };
  if (kind === "PRODUCT") return { schemaVersion: 1, name: "", description: "", price: { kind: "display", label: "" }, image };
  if (kind === "STORY") return { schemaVersion: 1, title: "", excerpt: "", body: [], image: { desktop: image, mobile: image } };
  return { schemaVersion: 1, title: "", description: "", image: { desktop: image, mobile: image }, metadata: [], productRefs: [] };
};
const request = async (path: string, method = "GET", body?: unknown, signal?: AbortSignal) => {
  const response = await fetch(`/api/admin/cms${path}`, { method, signal, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const data = await response.json().catch(() => ({ error: "Request gagal. Muat ulang dan coba kembali." }));
  if (!response.ok) throw new Error([data.error, ...(data.issues ?? []).slice(0, 8).map((issue: { path: string; message: string }) => `${issue.path}: ${issue.message}`)].join("\n"));
  return data;
};

const CmsWorkspace = ({ section }: { section: CmsSection }) => {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("document");
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [payload, setPayload] = useState<Json | null>(null);
  const [version, setVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const current = cmsSections.find((item) => item.id === section)!;
  const kind = "kind" in current ? current.kind : undefined;
  const collection = kind && ["PRODUCT", "STORY", "LOOKBOOK"].includes(kind);
  useUnsavedChanges(dirty);
  const choose = useCallback((document: CmsDocument) => {
    setSelectedId(document.id); setVersion(document.version);
    setPayload((document.draftRevision?.payload as Json | undefined) ?? emptyPayload(document.kind));
    setDirty(false); setError(""); setCreating(false);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    request("", "GET", undefined, controller.signal).then((data: Workspace) => {
      setWorkspace(data);
      if (requestedId) { const requested = data.documents.find((item) => item.id === requestedId && item.kind === kind); if (requested) choose(requested); }
      if (kind === "HOME" || kind === "SITE") {
        const document = data.documents.find((item) => item.kind === kind);
        if (document) choose(document);
        else setError("Konten awal belum tersedia. Jalankan cms:seed sesuai petunjuk README.");
      }
    }).catch((cause) => { if (!controller.signal.aborted) setError(cause.message); });
    return () => controller.abort();
  }, [choose, kind, requestedId]);
  const refresh = async (id = selectedId, preserveEdit = false) => {
    const data = await request("") as Workspace; setWorkspace(data);
    const document = data.documents.find((item) => item.id === id);
    if (document && !preserveEdit) choose(document);
    if (!document && !preserveEdit) { setSelectedId(""); setPayload(null); setDirty(false); }
  };
  const perform = async (operation: () => Promise<void>) => {
    if (pending) return;
    setPending(true); setError(""); setMessage("");
    try { await operation(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Operasi gagal. Silakan coba kembali."); }
    finally { setPending(false); }
  };
  const upload = async (file: File, expectedKind?: "IMAGE" | "VIDEO"): Promise<CmsMedia> => {
    if (pending) throw new Error("Tunggu operasi yang sedang berjalan.");
    setPending(true); setError("");
    try {
      const response = await fetch("/api/admin/cms/media", { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream", "x-file-name": encodeURIComponent(file.name), ...(expectedKind && { "x-media-kind": expectedKind }) }, body: file });
      const data = await response.json();
      if (!response.ok || !data.asset) throw new Error(data.error || "Upload gagal.");
      setWorkspace((current) => current && ({ ...current, media: [data.asset, ...current.media] }));
      return data.asset;
    } finally { setPending(false); }
  };
  const createContent = () => {
    if (kind === "PRODUCT" || kind === "STORY") { window.location.assign(kind === "PRODUCT" ? "/cms/products/new" : "/cms/blog/new"); return; }
    setCreating(true); setNewSlug("");
  };
  const selected = workspace?.documents.find((item) => item.id === selectedId);
  const save = (status: "DRAFT" | "PUBLISHED") => { void perform(async () => {
    const savedPayload = selected?.kind === "LOOKBOOK" && payload ? normalizeLookbook(payload) : payload;
    await request(`/documents/${selectedId}`, "PUT", { payload: savedPayload, copyReviewed: false, status, expectedVersion: version });
    await refresh(); setMessage(status === "PUBLISHED" ? "Konten berhasil dipublikasikan." : "Draft berhasil disimpan.");
  }); };
  const back = () => {
    if (dirty && !window.confirm("Tinggalkan perubahan yang belum disimpan?")) return;
    setSelectedId(""); setPayload(null); setDirty(false); setError(""); setMessage("");
  };
  return (
    <div className="cms-admin space-y-6 font-arusa-body text-cms-ink">
      {!selected && <div className="flex items-end justify-between gap-4"><div><h1 className="font-arusa-display text-4xl">{current.title}</h1><p className="mt-3 text-sm text-cms-muted">{current.description}</p></div>{collection && <button type="button" disabled={pending || !workspace} className="cms-button" onClick={createContent}>Tambah {current.label}</button>}</div>}
      {message && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">{message}</p>}
      {error && <p role="alert" className="whitespace-pre-wrap rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
      {!workspace && <div className="cms-panel p-8"><p role="status">{error ? "Konten belum dapat dimuat." : "Memuat konten…"}</p>{error && <button className="cms-button-secondary mt-4" onClick={() => window.location.reload()}>Muat ulang</button>}</div>}
      {workspace && <MediaUploadProvider upload={upload} busy={pending}><fieldset disabled={pending} className="min-w-0 space-y-6 disabled:opacity-60">
        {creating && <form className="cms-panel space-y-4 p-6" onSubmit={(event) => { event.preventDefault(); void perform(async () => {
          const created = await request("/documents", "POST", { kind, slug: newSlug }); await refresh(created.id);
        }); }}><label className="block space-y-2 text-sm"><span>Slug / alamat konten</span><input autoFocus value={newSlug} onChange={(event) => setNewSlug(event.target.value)} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={160} className="cms-input" /></label><div className="flex gap-3"><button type="submit" className="cms-button">Buat konten</button><button type="button" className="cms-button-secondary" onClick={() => setCreating(false)}>Batal</button></div></form>}
        {collection && !selected && <ContentCollection documents={workspace.documents.filter((item) => item.kind === kind)} kind={kind!} onChoose={choose} onCreate={createContent} />}
        {selected && payload !== null && <DocumentEditor document={selected} payload={payload} workspace={workspace} dirty={dirty} onChange={(next) => { setPayload(next); setDirty(true); }} onSave={save} onBack={collection ? back : undefined} />}
        {section === "media" && <nav aria-label="Media" className="flex gap-4 border-b border-cms-line pb-4 text-sm"><Link href="/cms/media" className="text-cms-muted underline">Gambar katalog & artikel</Link><span aria-current="page">Video, SVG & aset landing</span></nav>}
        {section === "media" && <MediaLibrary media={workspace.media} driver={workspace.storage.driver} onUpload={(file) => { void upload(file).catch((cause) => setError(cause.message)); }} />}
      </fieldset></MediaUploadProvider>}
    </div>
  );
};

export { CmsWorkspace };
