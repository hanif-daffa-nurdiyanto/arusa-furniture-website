"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput, SiteSelect, SiteDiv } from "@/shared/site/localized-elements";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Save, Settings, ShoppingCart, BookOpen } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";
import { RequestError } from "@/shared/lib/request-error";
import { CURRENCIES, type SiteSettings } from "@/shared/site/site-config";
import { useSiteSettings } from "@/shared/site/site-settings-provider";

const SettingsEditor = ({ initialSettings }: { initialSettings: SiteSettings }) => {
  const id = useId();
  const router = useRouter();
  const site = useSiteSettings();
  const [draft, setDraft] = useState(initialSettings);
  const [baseline, setBaseline] = useState(initialSettings);
  const [tab, setTab] = useState("general");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  useUnsavedChanges(dirty);
  const save = useMutation({ mutationFn: async (input: SiteSettings): Promise<SiteSettings> => {
    const response = await fetch("/api/cms/settings", { method: "PATCH", headers: { "Content-Type": "application/json", "X-CMS-Request": "1" }, body: JSON.stringify(input) });
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new RequestError(result?.error || "Pengaturan gagal disimpan.", response.status, result?.fields);
    return result;
  } });

  return (
    <form noValidate onSubmit={async (event) => {
      event.preventDefault(); if (!dirty || save.isPending) return; setFields({}); setMessage("");
      try {
        const saved = await save.mutateAsync(draft);
        setDraft(saved); setBaseline(saved); site.update(saved); setMessage("Pengaturan berhasil disimpan."); router.refresh();
      } catch (error) { if (error instanceof RequestError) { setFields(error.fields); setMessage(error.message); } else setMessage("Pengaturan belum tersimpan. Coba kembali."); }
    }}>
      <CmsPageHeader title="Pengaturan situs">{dirty && <CmsButton type="submit" disabled={save.isPending}><Save size={16} aria-hidden="true" /><SiteText text={save.isPending ? "Menyimpan…" : "Simpan perubahan"} /></CmsButton>}</CmsPageHeader>
      <section className="cms-panel max-w-3xl p-6">
        <SiteDiv role="tablist" aria-label="Pengaturan situs" className="mb-6 flex flex-wrap border-b border-border">
          {[{ key: "general", label: "General", icon: Settings }, { key: "marketplace", label: "Marketplace", icon: ShoppingCart }, { key: "blog", label: "Blog", icon: BookOpen }].map(({ key, label, icon: Icon }) => <SiteButton key={key} id={`${id}-${key}-tab`} type="button" role="tab" aria-selected={tab === key} aria-controls={`${id}-${key}-panel`} tabIndex={tab === key ? 0 : -1}
            className={`flex items-center gap-2 border-b-2 ${tab === key ? "border-primary" : "border-transparent text-muted"}`} onClick={() => setTab(key)} onKeyDown={(event) => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault(); const tabs = ["general", "marketplace", "blog"]; const index = tabs.indexOf(key); const next = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[tabs.length - 1] : tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
              setTab(next); document.getElementById(`${id}-${next}-tab`)?.focus();
            }}><Icon size={16} aria-hidden="true" /><SiteText text={label} /></SiteButton>)}
        </SiteDiv>
        <div role="tabpanel" id={`${id}-general-panel`} aria-labelledby={`${id}-general-tab`} hidden={tab !== "general"} className="space-y-5">
          <div><label htmlFor={`${id}-name`} className="mb-2 block text-sm font-medium"><SiteText text={"Nama website *"} /></label><SiteInput id={`${id}-name`} value={draft.name} maxLength={100} required disabled={save.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, name: event.target.value }))} aria-invalid={!!fields.name} />{fields.name && <p role="alert" className="mt-2 text-sm text-destructive"><SiteText text={fields.name} /></p>}</div>
          <div><label htmlFor={`${id}-language`} className="mb-2 block text-sm font-medium"><SiteText text={"Bahasa"} /></label><SiteSelect id={`${id}-language`} value={draft.language} disabled={save.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, language: event.target.value as SiteSettings["language"] }))}><option value="id"><SiteText text={"Bahasa Indonesia"} /></option><option value="en"><SiteText text={"English"} /></option></SiteSelect><p className="mt-2 text-xs leading-6 text-muted"><SiteText text={"Bahasa antarmuka situs publik dan CMS. Konten editor mengikuti bahasa penulis."} /></p></div>
        </div>
        <div role="tabpanel" id={`${id}-marketplace-panel`} aria-labelledby={`${id}-marketplace-tab`} hidden={tab !== "marketplace"} className="space-y-4">
          <div className="flex items-center justify-between gap-5"><label htmlFor={`${id}-marketplace`} className="font-medium"><SiteText text="Aktifkan marketplace" /></label><SiteButton id={`${id}-marketplace`} type="button" role="switch" aria-checked={draft.marketplaceEnabled} aria-label="Aktifkan marketplace" disabled={save.isPending} onClick={() => setDraft((previous) => ({ ...previous, marketplaceEnabled: !previous.marketplaceEnabled }))} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${draft.marketplaceEnabled ? "bg-primary" : "bg-muted"}`}><span className={`absolute top-1 size-4 rounded-full bg-white transition-all ${draft.marketplaceEnabled ? "left-6" : "left-1"}`} /></SiteButton></div>
          <p className="text-sm leading-7 text-muted"><SiteText text="Tampilkan harga, diskon, keranjang, dan checkout di situs publik. Atur harga setiap produk melalui editor produk." /></p>
          <p className="text-sm leading-7 text-muted"><SiteText text="Checkout masih simulasi dengan pilihan pengiriman dummy. Tidak ada pembayaran atau pesanan yang diproses." /></p>
          <div><label htmlFor={`${id}-currency`} className="mb-2 block text-sm font-medium"><SiteText text="Mata uang" /></label><SiteSelect id={`${id}-currency`} value={draft.currency} disabled={save.isPending} onChange={(event) => setDraft((previous) => ({ ...previous, currency: event.target.value }))} aria-invalid={!!fields.currency}>{CURRENCIES.map((currency) => <option key={currency} value={currency}>{currency}</option>)}</SiteSelect><p className="mt-2 text-xs leading-6 text-muted"><SiteText text="Mengubah format mata uang tanpa konversi nominal otomatis. Periksa kembali harga produk setelah mengganti mata uang." /></p>{fields.currency && <p role="alert" className="mt-2 text-sm text-destructive"><SiteText text={fields.currency} /></p>}</div>
          {fields.marketplaceEnabled && <p role="alert" className="text-sm text-destructive"><SiteText text={fields.marketplaceEnabled} /></p>}
        </div>
        <div role="tabpanel" id={`${id}-blog-panel`} aria-labelledby={`${id}-blog-tab`} hidden={tab !== "blog"} className="space-y-4">
          <div className="flex items-center justify-between gap-5"><label htmlFor={`${id}-blog-index`} className="font-medium"><SiteText text="Tampilkan daftar isi" /></label><SiteButton id={`${id}-blog-index`} type="button" role="switch" aria-checked={draft.blogShowIndex} aria-label="Tampilkan daftar isi" disabled={save.isPending} onClick={() => setDraft((previous) => ({ ...previous, blogShowIndex: !previous.blogShowIndex }))} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${draft.blogShowIndex ? "bg-primary" : "bg-muted"}`}><span className={`absolute top-1 size-4 rounded-full bg-white transition-all ${draft.blogShowIndex ? "left-6" : "left-1"}`} /></SiteButton></div>
          <p className="text-sm leading-7 text-muted"><SiteText text="Daftar isi otomatis mengambil heading H2 artikel dan tampil di sidebar, di bawah informasi penulis." /></p>
          {fields.blogShowIndex && <p role="alert" className="text-sm text-destructive"><SiteText text={fields.blogShowIndex} /></p>}
        </div>
        {message && <p role={save.isError || Object.keys(fields).length > 0 ? "alert" : "status"} className="mt-6 text-sm"><SiteText text={message} /></p>}
      </section>
    </form>
  );
};

export { SettingsEditor };
