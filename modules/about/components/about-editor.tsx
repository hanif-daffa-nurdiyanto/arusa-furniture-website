"use client";

import { DiscardDraftButton } from "@/shared/ui/cms/discard-draft-button";
import { SiteText } from "@/shared/site/site-text";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ExternalLink, FilePenLine, Send } from "lucide-react";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";
import { CmsButton, cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";
import { richDocumentSignature } from "@/shared/rich-text/document";
import { RichTextEditor } from "@/shared/rich-text/rich-text-editor";
import { AboutError, parseAboutContent } from "../lib/about-validation";
import { updateAboutContent } from "../lib/about-api";
import type { AboutContent } from "../types";

const AboutEditor = ({ initialContent }: { initialContent: AboutContent }) => {
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState(initialContent);
  const [baseline, setBaseline] = useState(initialContent);
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);
  const dirty = richDocumentSignature(draft.content) !== richDocumentSignature(baseline.content);
  useUnsavedChanges(dirty);
  const save = useMutation({ mutationFn: updateAboutContent });

  const saveWithStatus = async (status: AboutContent["status"], restore = false) => {
    if (save.isPending || (status === "DRAFT" && !dirty)) return;
    setMessage(""); setInvalid(false);
    try {
      const saved = await save.mutateAsync(parseAboutContent({ ...(restore && baseline.published ? baseline.published : draft), version: draft.version, status }));
      setDraft(saved); setBaseline(saved); setRevision((value) => value + 1); setMessage(status === "PUBLISHED" ? "Konten tentang berhasil dipublikasikan." : "Draft berhasil disimpan.");
    } catch (error) {
      setInvalid(true);
      setMessage(error instanceof AboutError ? error.fields.content || error.message : "Konten belum tersimpan. Silakan coba kembali.");
    }
  };

  return (
    <form noValidate onSubmit={(event) => { event.preventDefault(); void saveWithStatus("DRAFT"); }}>
      <CmsPageHeader title="Tentang Kami">
        {baseline.published && (dirty || baseline.status === "DRAFT") && <DiscardDraftButton disabled={save.isPending} onDiscard={() => void saveWithStatus("PUBLISHED", true)} />}
        <Link href="/about" target="_blank" rel="noopener noreferrer" className={cmsButtonClass("outline")}><ExternalLink size={16} aria-hidden="true" /><SiteText text={"Lihat halaman"} /></Link>
        {dirty && <CmsButton type="submit" variant="outline" disabled={save.isPending}><FilePenLine size={16} aria-hidden="true" /><SiteText text={save.isPending && save.variables?.status === "DRAFT" ? "Saving draft..." : "Save as Draft"} /></CmsButton>}
        <CmsButton disabled={save.isPending || (!dirty && baseline.status === "PUBLISHED")} onClick={() => void saveWithStatus("PUBLISHED")}><Send size={16} aria-hidden="true" /><SiteText text={save.isPending && save.variables?.status === "PUBLISHED" ? "Publishing..." : "Publish"} /></CmsButton>
      </CmsPageHeader>
      {message && <p role={invalid ? "alert" : "status"} className={`mb-5 text-sm ${invalid ? "text-destructive" : "text-primary"}`}><SiteText text={message} /></p>}
      <section className="cms-panel p-6">
        <RichTextEditor key={revision} label="Konten tentang" value={draft.content} disabled={save.isPending} className="min-h-[65dvh]"
          onChange={(content) => { setMessage(""); setInvalid(false); setDraft((previous) => ({ ...previous, content })); }} />
      </section>
    </form>
  );
};

export { AboutEditor };
