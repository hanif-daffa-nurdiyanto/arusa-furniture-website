"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput } from "@/shared/site/localized-elements";
import { Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { MAX_MEDIA_SIZE, MEDIA_ACCEPT } from "../constants";
import { useMediaUpload } from "../hooks/use-media";
import type { MediaItem } from "../types";

const MediaUpload = ({ onUploaded }: { onUploaded?: (media: MediaItem) => void }) => {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState("");
  const upload = useMediaUpload();

  return (
    <div className="cms-panel p-6">
      <label htmlFor={inputId} className="block font-medium"><SiteText text={"Upload gambar"} /></label>
      <p id={`${inputId}-help`} className="mt-1 text-sm text-muted"><SiteText text={"JPEG, PNG, WebP, atau GIF. Maksimal 10 MB per file."} /></p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <SiteInput ref={input} id={inputId} type="file" accept={MEDIA_ACCEPT} disabled={upload.isPending}
          aria-describedby={`${inputId}-help`} className="min-w-0 flex-1 text-sm file:mr-4 file:border file:border-border file:bg-background file:px-4 file:py-2"
          onChange={(event) => {
            const selected = event.target.files?.[0] ?? null;
            upload.reset();
            setValidationError("");
            if (selected && (selected.size === 0 || selected.size > MAX_MEDIA_SIZE)) {
              setValidationError("Pilih file berukuran 1 byte sampai 10 MB.");
              setFile(null);
              return;
            }
            setFile(selected);
          }} />
        <SiteButton type="button" disabled={!file || upload.isPending}
          onClick={() => {
            if (!file || upload.isPending) return;
            upload.mutate(file, { onSuccess: (media) => {
              setFile(null);
              if (input.current) input.current.value = "";
              onUploaded?.(media);
            } });
          }}
          className="cms-button cms-button-primary disabled:cursor-not-allowed disabled:opacity-50">
          <Upload size={18} aria-hidden="true" />
          <SiteText text={upload.isPending ? "Mengupload…" : "Upload gambar"} />
        </SiteButton>
      </div>
      {upload.isPending && (
        <div role="status" className="mt-4 space-y-2 text-sm">
          <p><SiteText text={upload.progress >= 99 ? "Memproses gambar…" : `Mengirim gambar: ${upload.progress}%`} /></p>
          <progress value={upload.progress} max={100} aria-label="Progres upload" className="h-2 w-full accent-primary" />
        </div>
      )}
      {(validationError || upload.error) && <p role="alert" className="mt-4 text-sm text-destructive">{validationError || upload.error?.message}</p>}
      {upload.isSuccess && <p role="status" className="mt-4 text-sm text-primary"><SiteText text={"Gambar berhasil disimpan."} /></p>}
    </div>
  );
};

export { MediaUpload };
