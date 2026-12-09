"use client";

import { SiteText } from "@/shared/site/site-text";
import { SiteInput, SiteTextarea } from "@/shared/site/localized-elements";
import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";
import { CmsButton } from "@/shared/ui/cms/cms-button";
import { ContactError, parseContactMessage } from "../lib/contact-validation";
import { sendContactMessage } from "../lib/contact-api";
import type { ContactMessageInput } from "../types";

const emptyMessage: ContactMessageInput = { name: "", company: "", email: "", message: "" };
const ContactForm = () => {
  const id = useId();
  const [draft, setDraft] = useState({ ...emptyMessage });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const send = useMutation({ mutationFn: sendContactMessage });
  const controls = [
    { key: "name", label: "Nama", type: "text", autoComplete: "name", max: 100, required: true },
    { key: "company", label: "Perusahaan", type: "text", autoComplete: "organization", max: 160, required: false },
    { key: "email", label: "Email", type: "email", autoComplete: "email", max: 254, required: true },
  ] as const;

  return (
    <form method="post" noValidate className="space-y-6 border-t border-border pt-8" onSubmit={async (event) => {
      event.preventDefault();
      if (send.isPending) return;
      const website = String(new FormData(event.currentTarget).get("website") || "");
      setFields({}); setError(""); send.reset();
      try {
        await send.mutateAsync({ ...parseContactMessage(draft), website });
        setDraft({ ...emptyMessage });
      } catch (failure) {
        if (failure instanceof ContactError) { setFields(failure.fields); setError(failure.message); }
        else setError("Pesan belum terkirim. Periksa koneksi dan coba kembali.");
      }
    }}>
      <div><h2 className="text-xl font-semibold"><SiteText text={"Kirim pesan"} /></h2><p className="mt-2 text-sm leading-6 text-muted"><SiteText text={"Ceritakan kebutuhan atau pertanyaan Anda melalui form berikut."} /></p></div>
      <div className="grid gap-5 sm:grid-cols-2">
        {controls.map(({ key, label, type, autoComplete, max, required }) => (
          <div key={key} className={key === "email" ? "sm:col-span-2" : ""}>
            <label htmlFor={`${id}-${key}`} className="mb-2 block text-sm font-medium"><SiteText text={label} /><SiteText text={required ? " *" : " (opsional)"} /></label>
            <SiteInput id={`${id}-${key}`} name={key} type={type} autoComplete={autoComplete} maxLength={max} required={required}
              value={draft[key]} disabled={send.isPending} aria-invalid={!!fields[key]} aria-describedby={fields[key] ? `${id}-${key}-error` : undefined}
              onChange={(event) => setDraft((previous) => ({ ...previous, [key]: event.target.value }))} />
            {fields[key] && <p id={`${id}-${key}-error`} className="mt-2 text-sm text-destructive"><SiteText text={fields[key]} /></p>}
          </div>
        ))}
      </div>
      <div>
        <label htmlFor={`${id}-message`} className="mb-2 block text-sm font-medium"><SiteText text={"Pesan *"} /></label>
        <SiteTextarea id={`${id}-message`} name="message" rows={7} maxLength={5000} required disabled={send.isPending}
          value={draft.message} aria-invalid={!!fields.message} aria-describedby={fields.message ? `${id}-message-error` : undefined}
          onChange={(event) => setDraft((previous) => ({ ...previous, message: event.target.value }))} />
        {fields.message && <p id={`${id}-message-error`} className="mt-2 text-sm text-destructive"><SiteText text={fields.message} /></p>}
      </div>
      <div hidden aria-hidden="true"><label htmlFor={`${id}-website`}><SiteText text={"Website"} /></label><SiteInput id={`${id}-website`} type="text" name="website" tabIndex={-1} autoComplete="off" /></div>
      {error && <p role="alert" className="text-sm text-destructive"><SiteText text={error} /></p>}
      {send.isSuccess && !error && <p role="status" className="flex items-start gap-2 rounded-md bg-secondary p-3 text-sm text-primary"><CheckCircle2 size={18} className="shrink-0" aria-hidden="true" /><SiteText text={"Pesan Anda berhasil dikirim. Terima kasih telah menghubungi kami."} /></p>}
      <CmsButton type="submit" disabled={send.isPending} className="w-full sm:w-auto">
        {send.isPending ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
        <SiteText text={send.isPending ? "Mengirim…" : "Kirim pesan"} />
      </CmsButton>
    </form>
  );
};

export { ContactForm };
