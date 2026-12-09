"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput, SiteSelect } from "@/shared/site/localized-elements";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { LoaderCircle, Search, SlidersHorizontal, X } from "lucide-react";
import { CmsButton } from "./cms/cms-button";

type CatalogSearchProps = {
  search: string;
  label: string;
  pending: boolean;
  onApply: (search: string, filter: string) => void;
  filter?: { label: string; value: string; options: string[] };
};

const CatalogSearch = ({ search, label, pending, onApply, filter }: CatalogSearchProps) => {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draftSearch, setDraftSearch] = useState(search);
  const [draftFilter, setDraftFilter] = useState(filter?.value || "");
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <div className="space-y-3">
      <form role="search" aria-label={label} className="flex items-center gap-3" onSubmit={(event) => {
        event.preventDefault();
        if (!pending) onApply(draftSearch.trim(), filter?.value || "");
      }}>
        <div className="relative min-w-0 flex-1">
          <label htmlFor={`${id}-search`} className="sr-only"><SiteText text={label} /></label>
          <SiteInput id={`${id}-search`} name="search" type="search" placeholder={label} maxLength={100}
            value={draftSearch} disabled={pending} onChange={(event) => setDraftSearch(event.target.value)} className="catalog-search-input" />
          <SiteButton type="submit" disabled={pending} aria-label={label} title={label}
            className="absolute inset-y-0 left-1 flex w-10 items-center justify-center rounded-md text-muted transition-colors hover:text-primary disabled:opacity-50">
            {pending ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
          </SiteButton>
          {draftSearch.length > 0 && <SiteButton type="button" disabled={pending} aria-label="Hapus pencarian" title="Hapus pencarian"
            onClick={() => { setDraftSearch(""); onApply("", filter?.value || ""); }}
            className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-md text-muted transition-colors hover:text-primary disabled:opacity-50"><X size={17} aria-hidden="true" /></SiteButton>}
        </div>
        {filter && <SiteButton type="button" disabled={pending} aria-label={filter.value ? `Buka filter, ${filter.label.toLowerCase()} ${filter.value}` : "Buka filter"} aria-haspopup="dialog" aria-controls={`${id}-filter-dialog`} title="Filter"
          onClick={() => { setDraftFilter(filter.value); dialog.current?.showModal(); }}
          className={`relative flex size-12 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-accent disabled:opacity-50 ${filter.value ? "bg-secondary text-primary" : "text-muted"}`}>
          <SlidersHorizontal size={25} aria-hidden="true" />
          {filter.value && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary"><span className="sr-only"><SiteText text={"Filter aktif"} /></span></span>}
        </SiteButton>}
      </form>
      {filter?.value && <SiteButton type="button" disabled={pending} aria-label={`Hapus filter ${filter.value}`} onClick={() => onApply(draftSearch.trim(), "")}
        className="inline-flex max-w-full items-center gap-2 rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-primary disabled:opacity-50">
        <span className="truncate">{filter.value}</span><X size={14} className="shrink-0" aria-hidden="true" />
      </SiteButton>}
      {filter && <dialog ref={dialog} id={`${id}-filter-dialog`} aria-labelledby={`${id}-filter-title`}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close();
        }}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-sm overflow-y-auto rounded-xl border border-border bg-surface p-6 text-foreground shadow-xl backdrop:bg-black/40">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h2 id={`${id}-filter-title`} className="text-lg font-semibold"><SiteText text={"Filter"} /></h2>
          <CmsButton variant="ghost" icon aria-label="Tutup filter" title="Tutup" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></CmsButton>
        </div>
        <label htmlFor={`${id}-category`} className="mb-2 block text-sm font-medium">{filter.label}</label>
        <SiteSelect id={`${id}-category`} value={draftFilter} disabled={pending} onChange={(event) => setDraftFilter(event.target.value)}>
          <option value=""><SiteText text={"Semua kategori"} /></option>
          {filter.options.map((value) => <option key={value} value={value}>{value}</option>)}
          {filter.value && !filter.options.includes(filter.value) && <option value={filter.value}>{filter.value}</option>}
        </SiteSelect>
        <div className="mt-6 flex justify-end gap-2">
          <CmsButton variant="outline" disabled={pending} onClick={() => setDraftFilter("")}><SiteText text={"Reset"} /></CmsButton>
          <CmsButton disabled={pending} onClick={() => { dialog.current?.close(); onApply(draftSearch.trim(), draftFilter); }}><SiteText text={"Terapkan"} /></CmsButton>
        </div>
      </dialog>}
    </div>
  );
};

export { CatalogSearch };
