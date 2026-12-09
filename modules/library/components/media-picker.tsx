"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteDiv } from "@/shared/site/localized-elements";
import type { ReactNode } from "react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Search, Upload, X } from "lucide-react";
import type { MediaItem } from "../types";
import { MediaBrowser } from "./media-browser";
import { MediaUpload } from "./media-upload";

type MediaPickerProps = { onSelect: (media: MediaItem) => void; disabled?: boolean; label?: string; icon?: ReactNode; triggerClassName?: string };

const MediaPicker = ({ onSelect, disabled = false, label = "Pilih gambar", icon, triggerClassName }: MediaPickerProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"search" | "upload">("search");
  const selectMedia = (media: MediaItem) => {
    if (!dialog.current?.open) return;
    onSelect(media);
    dialog.current.close();
  };
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <>
      <SiteButton type="button" disabled={disabled} aria-label={label} title={label} onClick={() => { setTab("search"); setOpen(true); dialog.current?.showModal(); }}
        className={triggerClassName ?? `cms-button cms-button-outline disabled:opacity-50 ${icon ? "cms-button-icon" : ""}`}>{icon || <SiteText text={label} />}</SiteButton>
      <dialog ref={dialog} aria-labelledby={titleId} onClose={() => setOpen(false)}
        className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-5xl overflow-y-auto border border-border bg-background p-6 text-foreground backdrop:bg-black/40">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-xl font-medium"><SiteText text={"Pilih gambar"} /></h2>
          <SiteButton type="button" aria-label="Tutup pemilih gambar" title="Tutup" className="cms-button cms-button-outline cms-button-icon" onClick={() => dialog.current?.close()}><X size={18} aria-hidden="true" /></SiteButton>
        </div>
        {open && (
          <>
            <SiteDiv role="tablist" aria-label="Sumber gambar" className="mb-6 flex gap-2 border-b border-border">
              {(["search", "upload"] as const).map((value) => (
                <SiteButton key={value} type="button" role="tab" id={`${titleId}-${value}-tab`}
                  aria-selected={tab === value} aria-controls={`${titleId}-${value}-panel`} tabIndex={tab === value ? 0 : -1}
                  onClick={() => setTab(value)}
                  onKeyDown={(event) => {
                    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                    event.preventDefault();
                    const next = event.key === "Home" ? "search" : event.key === "End" ? "upload" : value === "search" ? "upload" : "search";
                    setTab(next);
                    document.getElementById(`${titleId}-${next}-tab`)?.focus();
                  }}
                  className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium ${tab === value ? "border-primary text-foreground" : "border-transparent text-muted"}`}>
                  {value === "search" ? <Search size={18} aria-hidden="true" /> : <Upload size={18} aria-hidden="true" />}
                  <SiteText text={value === "search" ? "Cari" : "Upload"} />
                </SiteButton>
              ))}
            </SiteDiv>
            <div role="tabpanel" id={`${titleId}-search-panel`} aria-labelledby={`${titleId}-search-tab`} hidden={tab !== "search"}>
              <MediaBrowser mode="pick" onSelect={selectMedia} />
            </div>
            <div role="tabpanel" id={`${titleId}-upload-panel`} aria-labelledby={`${titleId}-upload-tab`} hidden={tab !== "upload"}>
              <MediaUpload onUploaded={selectMedia} />
            </div>
          </>
        )}
      </dialog>
    </>
  );
};

export { MediaPicker };
