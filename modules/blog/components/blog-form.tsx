"use client";

import { DiscardDraftButton } from "@/shared/ui/cms/discard-draft-button";
import { SiteText } from "@/shared/site/site-text";
import { SiteButton, SiteInput, SiteTextarea, SiteDiv } from "@/shared/site/localized-elements";
import { LoadingImage as Image } from "@/shared/ui/media/loading-image";
import { SiteLink as Link } from "@/shared/site/localized-link";
import { ExternalLink, FilePenLine, ImagePlus, Send, Trash2 } from "lucide-react";
import { CmsButton, cmsButtonClass } from "@/shared/ui/cms/cms-button";
import { CmsPageHeader } from "@/shared/ui/cms/cms-page-header";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { MediaPicker } from "@/modules/library/client";
import { useUnsavedChanges } from "@/shared/hooks/use-unsaved-changes";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { RichTextEditor } from "@/shared/rich-text/rich-text-editor";
import { richDocumentSignature } from "@/shared/rich-text/document";
import { EMPTY_DOCUMENT } from "@/shared/rich-text/validation";
import { useSaveBlog } from "../hooks/use-blog";
import { BlogRequestError } from "../lib/blog-api";
import { BlogError, parseBlogInput } from "../lib/blog-validation";
import type { Blog, BlogCover, BlogInput } from "../types";

const fromBlog = (blog?: Blog): BlogInput => ({
  title: blog?.title || "", slug: blog?.slug || "", summary: blog?.summary || "", content: blog?.content || EMPTY_DOCUMENT,
  seoTitle: blog?.seoTitle || "", seoDescription: blog?.seoDescription || "",
  status: blog?.status || "DRAFT", coverId: blog?.coverId || null, ...(blog && { version: blog.version }),
});

const draftSignature = (value: BlogInput) => {
  try { return JSON.stringify({ ...value, content: richDocumentSignature(value.content) }); }
  catch { return JSON.stringify(value); }
};

const BlogForm = ({ blog }: { blog?: Blog }) => {
  const router = useRouter();
  const { settings } = useSiteSettings();
  const instanceId = useId();
  const fieldId = (key: string) => `${instanceId}-${key}`;
  const [draft, setDraft] = useState(() => fromBlog(blog));
  const [published, setPublished] = useState(blog?.published || null);
  const [baseline, setBaseline] = useState(() => fromBlog(blog));
  const [cover, setCover] = useState<BlogCover | null>(blog?.cover || null);
  const [slugTouched, setSlugTouched] = useState(!!blog);
  const [tab, setTab] = useState("content");
  const [revision, setRevision] = useState(0);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const save = useSaveBlog(blog?.id);
  const payload = { ...draft, coverId: cover?.id || null };
  const dirty = draftSignature(payload) !== draftSignature(baseline);
  useUnsavedChanges(dirty);

  const saveArticle = async (status: BlogInput["status"], restore = false) => {
    if (save.isPending || (status === "DRAFT" && !dirty)) return;
    setFields({}); setMessage("");
    const values = restore && published ? { ...published, version: draft.version } : payload;
    try {
      const saved = await save.mutateAsync(parseBlogInput({ ...values, status }, !!blog));
      if (!blog) {
        setDraft(fromBlog()); setBaseline(fromBlog()); setCover(null); setSlugTouched(false); setRevision((value) => value + 1); save.reset();
        router.replace(`/cms/blog/${saved.id}`);
        return;
      }
      setPublished(saved.published || null);
      setDraft(fromBlog(saved)); setBaseline(fromBlog(saved)); setCover(saved.cover); setRevision((value) => value + 1);
      setMessage(status === "PUBLISHED" ? "Artikel berhasil dipublikasikan." : "Draft berhasil disimpan.");
    } catch (error) {
      if (error instanceof BlogError || error instanceof BlogRequestError) {
        setFields(error.fields); setMessage(error.message); setTab(error.fields.seoTitle || error.fields.seoDescription ? "seo" : "content");
      } else { setMessage("Artikel gagal disimpan. Silakan coba kembali."); }
    }
  };

  return (
    <form noValidate className="cms-editor" onSubmit={(event) => {
      event.preventDefault();
      void saveArticle("DRAFT");
    }}>
      <CmsPageHeader title={blog ? "Edit Artikel" : "Tambah Artikel"} backHref="/cms/blog">
        {published && (dirty || baseline.status === "DRAFT") && <DiscardDraftButton disabled={save.isPending} onDiscard={() => void saveArticle("PUBLISHED", true)} />}
        {blog && baseline.status === "PUBLISHED" ? <Link href={`/blog/${baseline.slug}`} target="_blank" rel="noopener noreferrer" className={cmsButtonClass("outline")}><ExternalLink size={16} /><SiteText text={"Lihat Detail"} /></Link> : <CmsButton variant="outline" disabled><ExternalLink size={16} /><SiteText text={"Lihat Detail"} /></CmsButton>}
        {dirty && <CmsButton type="submit" variant="outline" disabled={save.isPending}><FilePenLine size={16} /><SiteText text={save.isPending && save.variables?.status === "DRAFT" ? "Saving draft..." : "Save as Draft"} /></CmsButton>}
        <CmsButton disabled={save.isPending || (!dirty && baseline.status === "PUBLISHED")} onClick={() => void saveArticle("PUBLISHED")}><Send size={16} /><SiteText text={save.isPending && save.variables?.status === "PUBLISHED" ? "Publishing..." : "Publish"} /></CmsButton>
      </CmsPageHeader>
      {(message || (save.error instanceof BlogRequestError && save.error.status === 409)) && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        {message && <p role={save.isError || Object.values(fields).some(Boolean) ? "alert" : "status"} className="text-sm"><SiteText text={message} /></p>}
        {save.error instanceof BlogRequestError && save.error.status === 409 && <SiteButton type="button" onClick={() => window.location.reload()} className="text-sm underline"><SiteText text={"Muat ulang editor"} /></SiteButton>}
      </div>}
      {blog?.id && <Link href={`/cms/landing-stories?document=${blog.id}`} className="mb-5 inline-block text-sm underline">Gambar desktop & mobile untuk landing page</Link>}
      <div className="cms-editor-grid grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="cms-panel cms-article-panel flex min-w-0 flex-col p-6">
          <SiteDiv role="tablist" aria-label="Bagian editor artikel" className="mb-6 flex gap-4 border-b border-border">
            {[{ id: "content", label: "Konten" }, { id: "seo", label: "SEO" }].map(({ id, label }) => (
              <SiteButton key={id} type="button" role="tab" id={fieldId(`tab-${id}`)} aria-controls={fieldId(`panel-${id}`)} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
                onClick={() => setTab(id)} onKeyDown={(event) => {
                  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                  event.preventDefault();
                  const next = event.key === "Home" ? "content" : event.key === "End" ? "seo" : tab === "content" ? "seo" : "content";
                  setTab(next); document.getElementById(fieldId(`tab-${next}`))?.focus();
                }} className={`border-b-2 px-3 py-3 text-sm ${tab === id ? "border-primary" : "border-transparent text-muted"}`}><SiteText text={label} /></SiteButton>
            ))}
          </SiteDiv>
          <div role="tabpanel" id={fieldId("panel-content")} aria-labelledby={fieldId("tab-content")} hidden={tab !== "content"} className={`${tab === "content" ? "flex" : ""} flex-1 flex-col gap-5`}>
            {([{ key: "title", label: "Judul", max: 160 }, { key: "slug", label: "Slug", max: 160 }] as const).map(({ key, label, max }) => (
              <div key={key}><label htmlFor={fieldId(key)} className="mb-2 block text-sm leading-none font-medium"><SiteText text={label} /> *</label>
                <SiteInput id={fieldId(key)} value={draft[key]} maxLength={max} required disabled={save.isPending}
                  aria-invalid={!!fields[key]} aria-describedby={fields[key] ? fieldId(`error-${key}`) : undefined}
                  className="w-full border border-border bg-background px-4 py-3" onChange={(event) => {
                    const value = event.target.value; setMessage(""); setFields((previous) => ({ ...previous, [key]: "" }));
                    if (key === "slug") setSlugTouched(true);
                    setDraft((previous) => ({ ...previous, [key]: value, ...(key === "title" && !slugTouched && { slug: value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 160).replace(/-$/, "") }) }));
                  }} />
                {fields[key] && <p id={fieldId(`error-${key}`)} className="mt-2 text-sm text-destructive"><SiteText text={fields[key]} /></p>}
              </div>
            ))}
            <RichTextEditor key={revision} className="flex-1" value={draft.content} disabled={save.isPending} onChange={(content) => {
              setDraft((previous) => ({ ...previous, content })); setMessage(""); setFields((previous) => ({ ...previous, content: "" }));
            }} />
            {fields.content && <p role="alert" className="text-sm text-destructive"><SiteText text={fields.content} /></p>}
          </div>
          <div role="tabpanel" id={fieldId("panel-seo")} aria-labelledby={fieldId("tab-seo")} hidden={tab !== "seo"} className="space-y-5">
            <p className="text-sm text-muted"><SiteText text={"Kosongkan untuk memakai judul dan ringkasan artikel."} /></p>
            <div>
              <label htmlFor={fieldId("seoTitle")} className="mb-2 block text-sm font-medium"><SiteText text={"Meta title"} /></label>
              <SiteInput id={fieldId("seoTitle")} value={draft.seoTitle} maxLength={160} disabled={save.isPending} placeholder={draft.title || "Judul artikel"}
                onChange={(event) => { setDraft((previous) => ({ ...previous, seoTitle: event.target.value })); setMessage(""); setFields((previous) => ({ ...previous, seoTitle: "" })); }}
                aria-invalid={!!fields.seoTitle} aria-describedby={fields.seoTitle ? fieldId("error-seoTitle") : undefined} />
              {fields.seoTitle && <p id={fieldId("error-seoTitle")} className="mt-2 text-sm text-destructive"><SiteText text={fields.seoTitle} /></p>}
            </div>
            <div>
              <label htmlFor={fieldId("seoDescription")} className="mb-2 block text-sm font-medium"><SiteText text={"Meta description"} /></label>
              <SiteTextarea id={fieldId("seoDescription")} rows={4} value={draft.seoDescription} maxLength={320} disabled={save.isPending} placeholder={draft.summary || "Deskripsi singkat artikel"}
                onChange={(event) => { setDraft((previous) => ({ ...previous, seoDescription: event.target.value })); setMessage(""); setFields((previous) => ({ ...previous, seoDescription: "" })); }}
                aria-invalid={!!fields.seoDescription} aria-describedby={fields.seoDescription ? fieldId("error-seoDescription") : undefined} />
              {fields.seoDescription && <p id={fieldId("error-seoDescription")} className="mt-2 text-sm text-destructive"><SiteText text={fields.seoDescription} /></p>}
            </div>
            <div className="rounded-lg border border-border bg-background p-5">
              <p className="mb-3 text-xs font-medium text-muted"><SiteText text={"Pratinjau pencarian"} /></p>
              <p className="break-all text-xs text-muted"><SiteText text={"/blog/"} />{draft.slug || "slug-artikel"}</p>
              <p className="mt-2 text-lg font-medium text-primary">{draft.seoTitle || draft.title || "Judul artikel"} | {settings.name}</p>
              <p className="mt-2 text-sm leading-6 text-muted">{draft.seoDescription || draft.summary || "Deskripsi singkat artikel akan ditampilkan di sini."}</p>
            </div>
          </div>
        </div>
        <aside className="cms-panel space-y-4 p-6 lg:sticky lg:top-24" aria-labelledby={fieldId("cover-heading")}>
          <h2 id={fieldId("cover-heading")} className="text-lg font-semibold"><SiteText text={"Cover"} /></h2>
          {cover ? <div className="space-y-3"><Image src={`/api/library-media/${cover.id}/content`} alt={cover.alt} width={800} height={600} unoptimized className="aspect-4/3 w-full rounded-lg object-cover" /><p className="truncate text-xs text-muted" title={cover.name}>{cover.name}</p></div>
            : <div className="flex aspect-4/3 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-background text-muted"><ImagePlus size={28} aria-hidden="true" /><p className="text-xs"><SiteText text={"Belum ada cover"} /></p></div>}
          <div className="flex flex-wrap items-center gap-2">
            <MediaPicker disabled={save.isPending} label={cover ? "Ganti cover" : "Pilih cover"} onSelect={(media) => { setCover({ id: media.id, alt: media.alt, name: media.name }); setMessage(""); setFields((previous) => ({ ...previous, coverId: "" })); }} />
            {cover && <CmsButton variant="ghost" icon disabled={save.isPending} onClick={() => { setCover(null); setMessage(""); }} aria-label="Lepaskan cover" title="Lepaskan cover" className="text-destructive"><Trash2 size={16} /></CmsButton>}
          </div>
          {fields.coverId && <p role="alert" className="text-sm text-destructive"><SiteText text={fields.coverId} /></p>}
        </aside>
      </div>
    </form>
  );
};

export { BlogForm };
