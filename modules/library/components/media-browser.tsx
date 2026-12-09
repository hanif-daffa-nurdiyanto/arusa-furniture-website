"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput, SiteDiv } from "@/shared/site/localized-elements";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { RotateCcw, Search, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Pagination } from "@/shared/ui/pagination";
import { PageSkeleton } from "@/shared/ui/page-skeleton";
import { useMedia } from "../hooks/use-media";
import { MediaRequestError } from "../lib/media-api";
import type { MediaItem } from "../types";
import { MediaDetails } from "./media-details";

type MediaBrowserProps = { mode: "manage"; onSelect?: never } | { mode: "pick"; onSelect: (item: MediaItem) => void };

const MediaBrowser = ({ mode, onSelect }: MediaBrowserProps) => {
  const searchId = useId();
  const detailsId = useId();
  const detailsDialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { const element = detailsDialog.current; return () => element?.close(); }, []);
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const query = useMedia({ search, page, readyOnly: mode === "pick" });
  const selected = query.data?.items.find((item) => item.id === selectedId);
  const pageCount = Math.max(1, Math.ceil((query.data?.total ?? 0) / (query.data?.pageSize ?? 24)));
  const applySearch = () => {
    detailsDialog.current?.close();
    setSearch(draftSearch.trim()); setPage(1); setSelectedId(null);
  };

  return (
    <div className="space-y-6">
      <SiteDiv role="search" aria-label="Pencarian media" className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <label htmlFor={searchId} className="mb-2 block text-sm font-medium"><SiteText text={"Cari nama file"} /></label>
          <SiteInput id={searchId} value={draftSearch} onChange={(event) => setDraftSearch(event.target.value)} maxLength={100}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault(); event.stopPropagation(); applySearch();
            }}
            type="search" className="w-full border border-border bg-surface px-4 py-3" />
        </div>
        <SiteButton type="button" aria-label="Cari media" title="Cari media" onClick={applySearch}
          className="cms-button cms-button-outline cms-button-icon"><Search size={18} aria-hidden="true" /></SiteButton>
        {search.length > 0 && <SiteButton type="button" aria-label="Reset pencarian" title="Reset pencarian" className="cms-button cms-button-outline cms-button-icon" onClick={() => {
          detailsDialog.current?.close(); setSearch(""); setDraftSearch(""); setPage(1); setSelectedId(null);
        }}><RotateCcw size={18} aria-hidden="true" /></SiteButton>}
      </SiteDiv>
      {query.isPending && <PageSkeleton />}
      {query.error && (
        <div role="alert" className="space-y-3 border border-destructive p-4 text-sm text-destructive">
          <p><SiteText text={query.error.message} /></p>
          {query.error instanceof MediaRequestError && query.error.status === 401
            ? <Link href="/cms/login" className="underline"><SiteText text={"Login kembali"} /></Link>
            : <SiteButton type="button" className="underline" onClick={() => query.refetch()}><SiteText text={"Coba kembali"} /></SiteButton>}
        </div>
      )}
      {query.data && (
        <>
          <div role="status" className="text-sm text-muted">
            <SiteText text={query.isFetching ? "Memperbarui media…" : `${query.data.total} media`} />
          </div>
          {query.data.items.length === 0 && <p className="border border-dashed border-border p-8 text-center text-muted"><SiteText text={"Belum ada media pada halaman ini."} /></p>}
          <div aria-busy={query.isFetching} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {query.data.items.map((item) => (
              <SiteButton key={item.id} type="button" disabled={query.isPlaceholderData}
                aria-pressed={mode === "manage" ? selectedId === item.id : undefined}
                onClick={() => { if (mode === "pick") { onSelect(item); return; } setSelectedId(item.id); detailsDialog.current?.showModal(); }}
                className={`min-w-0 overflow-hidden rounded-lg border bg-surface text-left transition-colors hover:border-primary/40 disabled:opacity-50 ${selectedId === item.id ? "border-primary ring-1 ring-primary" : "border-border"}`}>
                {item.status === "READY" ? (
                  <Image src={`/api/library-media/${item.id}/content`} alt="" width={320} height={240} unoptimized
                    className="aspect-4/3 w-full bg-background object-cover" />
                ) : <span className="flex aspect-4/3 items-center justify-center bg-background p-3 text-center text-sm text-muted"><SiteText text={item.status === "DELETING" ? "Penghapusan tertunda" : "Upload belum selesai"} /></span>}
                <span className="block truncate px-3 pt-3 text-sm font-medium">{item.name}</span>
                <span className="block px-3 pt-1 pb-3 text-xs text-muted">{(item.size / 1024 / 1024).toFixed(2)}<SiteText text={" MB"} /></span>
              </SiteButton>
            ))}
          </div>
          <Pagination label="Halaman media" page={page} totalPages={pageCount} disabled={query.isPlaceholderData}
            onPageChange={(next) => { detailsDialog.current?.close(); setPage(next); setSelectedId(null); }} />

        </>
      )}
      {mode === "manage" && <dialog ref={detailsDialog} aria-labelledby={detailsId} onClose={() => setSelectedId(null)}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto border border-border bg-background p-5 text-foreground backdrop:bg-black/40">
        <div className="mb-5 flex items-center justify-between gap-4"><h2 id={detailsId} className="text-lg font-semibold"><SiteText text={"Detail media"} /></h2><SiteButton type="button" aria-label="Tutup detail media" className="cms-button cms-button-ghost cms-button-icon" onClick={() => detailsDialog.current?.close()}><X size={18} aria-hidden="true" /></SiteButton></div>
        {selected && <div className="grid items-start gap-5 sm:grid-cols-2">
          <div>{selected.status === "READY" && <Image src={`/api/library-media/${selected.id}/content`} alt={selected.alt || selected.name} width={700} height={700} naturalAspect unoptimized className="w-full rounded-lg border border-border bg-surface object-contain" />}</div>
          <MediaDetails key={selected.id} media={selected} onDeleted={() => {
            detailsDialog.current?.close(); setSelectedId(null);
            if (query.data?.items.length === 1 && page > 1) setPage(page - 1);
          }} />
        </div>}
      </dialog>}
    </div>
  );
};

export { MediaBrowser };
