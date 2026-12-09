"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput, SiteTextarea, SiteDiv } from "@/shared/site/localized-elements";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ExternalLink, Inbox, Save, Settings } from "lucide-react";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";
import { CmsButton, cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";
import { ContactError, normalizeMapEmbed, parseContactSettings } from "../lib/contact-validation";
import { updateContactSettings } from "../lib/contact-api";
import type { ContactSettings } from "../types";
import { ContactInbox } from "./contact-inbox";
import { ContactMap } from "./contact-map";

const ContactCmsEditor = ({ initialSettings }: { initialSettings: ContactSettings }) => {
  const id = useId();
  const [draft, setDraft] = useState(initialSettings);
  const [baseline, setBaseline] = useState(initialSettings);
  const [tab, setTab] = useState<"settings" | "inbox">("settings");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const save = useMutation({ mutationFn: updateContactSettings });
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  useUnsavedChanges(dirty);
  let mapPreview = "";
  try { mapPreview = normalizeMapEmbed(draft.mapEmbedUrl); } catch { /* Only render a validated Google Maps URL. */ }

  return (
    <div>
      <CmsPageHeader title="Kontak">
        <Link href="/contact" target="_blank" rel="noopener noreferrer" className={cmsButtonClass("outline")}><ExternalLink size={16} aria-hidden="true" /><SiteText text={"Lihat halaman"} /></Link>
        {tab === "settings" && dirty && <CmsButton type="submit" form={`${id}-form`} disabled={save.isPending}><Save size={16} aria-hidden="true" /><SiteText text={save.isPending ? "Menyimpan…" : "Simpan perubahan"} /></CmsButton>}
      </CmsPageHeader>
      <SiteDiv role="tablist" aria-label="Kelola kontak" className="mb-6 flex border-b border-border">
        {(["settings", "inbox"] as const).map((value) => (
          <SiteButton key={value} type="button" role="tab" id={`${id}-${value}-tab`} aria-controls={`${id}-${value}-panel`} aria-selected={tab === value} tabIndex={tab === value ? 0 : -1}
            className={`flex items-center gap-2 border-b-2 ${tab === value ? "border-primary text-foreground" : "border-transparent text-muted"}`}
            onClick={() => setTab(value)} onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next = event.key === "Home" ? "settings" : event.key === "End" ? "inbox" : value === "settings" ? "inbox" : "settings";
              setTab(next); document.getElementById(`${id}-${next}-tab`)?.focus();
            }}>
            {value === "settings" ? <Settings size={16} aria-hidden="true" /> : <Inbox size={16} aria-hidden="true" />}
            <SiteText text={value === "settings" ? "Informasi kontak" : "Pesan masuk"} />
          </SiteButton>
        ))}
      </SiteDiv>
      <div id={`${id}-settings-panel`} role="tabpanel" aria-labelledby={`${id}-settings-tab`} hidden={tab !== "settings"}>
        <form id={`${id}-form`} noValidate className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]" onSubmit={async (event) => {
          event.preventDefault();
          if (!dirty || save.isPending) return;
          setFields({}); setError(""); save.reset();
          try {
            const saved = parseContactSettings(await save.mutateAsync(parseContactSettings(draft)));
            setDraft(saved); setBaseline(saved);
          } catch (failure) {
            if (failure instanceof ContactError) { setFields(failure.fields); setError(failure.message); }
            else setError("Informasi kontak belum tersimpan. Silakan coba kembali.");
          }
        }}>
          <section className="cms-panel space-y-5 p-6">
            <div><h2 className="text-lg font-semibold"><SiteText text={"Informasi kontak"} /></h2><p className="mt-2 text-sm leading-6 text-muted"><SiteText text={"Informasi ini ditampilkan pada halaman kontak publik setelah disimpan."} /></p></div>
            {([{ key: "email", label: "Email", max: 254 }, { key: "phone", label: "Telepon", max: 40 }, { key: "address", label: "Alamat", max: 1000 }, { key: "mapEmbedUrl", label: "Embed Google Maps", max: 8192 }] as const).map(({ key, label, max }) => (
              <div key={key}>
                <label htmlFor={`${id}-${key}`} className="mb-2 block text-sm font-medium"><SiteText text={label} /></label>
                {key === "address" || key === "mapEmbedUrl"
                  ? <SiteTextarea id={`${id}-${key}`} rows={key === "address" ? 3 : 4} maxLength={max} disabled={save.isPending} value={draft[key]}
                      aria-invalid={!!fields[key]} aria-describedby={fields[key] ? `${id}-${key}-error` : key === "mapEmbedUrl" ? `${id}-map-help` : undefined}
                      onChange={(event) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))} />
                  : <SiteInput id={`${id}-${key}`} type={key === "email" ? "email" : "tel"} maxLength={max} disabled={save.isPending} value={draft[key]}
                      aria-invalid={!!fields[key]} aria-describedby={fields[key] ? `${id}-${key}-error` : undefined}
                      onChange={(event) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))} />}
                {key === "mapEmbedUrl" && <p id={`${id}-map-help`} className="mt-2 text-xs leading-6 text-muted"><SiteText text={"Google Maps → Bagikan → Sematkan peta. Tempel kode iframe atau URL src-nya. Kosongkan untuk menyembunyikan peta."} /></p>}
                {fields[key] && <p id={`${id}-${key}-error`} className="mt-2 text-sm text-destructive"><SiteText text={fields[key]} /></p>}
              </div>
            ))}
            {error && <p role="alert" className="text-sm text-destructive"><SiteText text={error} /></p>}
            {save.isSuccess && !error && !dirty && <p role="status" className="text-sm text-primary"><SiteText text={"Informasi kontak berhasil disimpan."} /></p>}
          </section>
          <aside className="cms-panel overflow-hidden xl:sticky xl:top-24">
            <div className="p-5"><h2 className="font-semibold"><SiteText text={"Preview peta"} /></h2><p className="mt-2 text-sm leading-6 text-muted"><SiteText text={"Pratinjau embed Google Maps yang akan ditampilkan."} /></p></div>
            {mapPreview ? <ContactMap url={mapPreview} /> : <p className="px-5 pb-5 text-sm text-muted"><SiteText text={"Masukkan URL embed yang valid untuk melihat peta."} /></p>}
          </aside>
        </form>
      </div>
      <div id={`${id}-inbox-panel`} role="tabpanel" aria-labelledby={`${id}-inbox-tab`} hidden={tab !== "inbox"}>
        {tab === "inbox" && <ContactInbox />}
      </div>
    </div>
  );
};

export { ContactCmsEditor };
