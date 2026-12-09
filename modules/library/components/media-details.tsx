"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteTextarea, SiteSection } from "@/shared/site/localized-elements";
import { useId, useRef, useState } from "react";
import { useMediaAlt, useMediaDelete } from "../hooks/use-media";
import type { MediaItem } from "../types";

const MediaDetails = ({ media, onDeleted }: { media: MediaItem; onDeleted: () => void }) => {
  const [alt, setAlt] = useState(media.alt);
  const save = useMediaAlt();
  const deletion = useMediaDelete();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const inputId = useId();
  const busy = save.isPending || deletion.isPending;

  return (
    <SiteSection aria-label="Detail media" className="cms-panel space-y-5 p-6">
      <div>
        <h2 className="break-words text-lg font-medium">{media.name}</h2>
        <p className="mt-2 text-sm text-muted">{media.mimeType} · {(media.size / 1024 / 1024).toFixed(2)}<SiteText text={" MB · Digunakan "} />{media.usageCount}<SiteText text={" kali"} /></p>
      </div>
      {media.status === "READY" && (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          const value = alt.trim();
          setAlt(value);
          save.mutate({ id: media.id, alt: value });
        }}>
          <label htmlFor={inputId} className="block text-sm font-medium"><SiteText text={"Alt text"} /></label>
          <p className="mt-1 text-sm text-muted"><SiteText text={"Deskripsikan gambar untuk membantu pengguna pembaca layar."} /></p>
          <SiteTextarea id={inputId} value={alt} maxLength={500} disabled={busy} rows={3}
            onChange={(event) => { setAlt(event.target.value); save.reset(); }}
            className="mt-3 w-full border border-border bg-background px-4 py-3" />
          <SiteButton type="submit" disabled={busy || alt === media.alt}
            className="cms-button cms-button-primary mt-3 disabled:opacity-50">
            <SiteText text={save.isPending ? "Menyimpan…" : "Simpan alt text"} />
          </SiteButton>
          {save.isSuccess && <p role="status" className="mt-3 text-sm text-primary"><SiteText text={"Alt text tersimpan."} /></p>}
          {save.error && <p role="alert" className="mt-3 text-sm text-destructive"><SiteText text={save.error.message} /></p>}
        </form>
      )}
      {media.status !== "READY" && <p className="text-sm text-muted"><SiteText text={media.status === "DELETING"
        ? "Penghapusan belum selesai. Coba hapus kembali."
        : "Upload belum selesai. Jika terputus, media dapat dibersihkan setelah 15 menit."} /></p>}
      <div className="border-t border-border pt-5">
        <SiteButton type="button" disabled={busy || media.usageCount > 0} onClick={() => { deletion.reset(); dialog.current?.showModal(); }}
          className="cms-button cms-button-outline text-destructive disabled:opacity-50"><SiteText text={"Hapus media"} /></SiteButton>
        {media.usageCount > 0 && <p className="mt-2 text-sm text-muted"><SiteText text={"Lepaskan pemakaian media sebelum menghapusnya."} /></p>}
        {deletion.error && <p role="alert" className="mt-3 text-sm text-destructive"><SiteText text={deletion.error.message} /></p>}
      </div>
      <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { if (deletion.isPending) event.preventDefault(); }}
        className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md border border-border bg-surface p-8 text-foreground backdrop:bg-black/40">
        <h2 id={titleId} className="text-xl font-medium"><SiteText text={"Hapus media ini?"} /></h2>
        <p className="mt-3 break-words leading-7 text-muted"><SiteText text={"Gambar “"} />{media.name}<SiteText text={"” akan dihapus secara permanen."} /></p>
        <div className="mt-6 flex flex-wrap gap-3">
          <SiteButton type="button" disabled={deletion.isPending} onClick={() => dialog.current?.close()} className="cms-button cms-button-outline"><SiteText text={"Batal"} /></SiteButton>
          <SiteButton type="button" disabled={deletion.isPending} className="cms-button cms-button-destructive disabled:opacity-50"
            onClick={async () => {
              try {
                await deletion.mutateAsync(media.id);
                dialog.current?.close();
                onDeleted();
              } catch { dialog.current?.close(); }
            }}>
            <SiteText text={deletion.isPending ? "Menghapus…" : "Hapus permanen"} />
          </SiteButton>
        </div>
      </dialog>
    </SiteSection>
  );
};

export { MediaDetails };
