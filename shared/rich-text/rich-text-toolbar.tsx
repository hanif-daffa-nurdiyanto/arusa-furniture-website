"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { Bold, Italic, Underline, Strikethrough, Heading2, Heading3, List, ListOrdered, Quote, SquareCode, Link2, Undo2, Redo2, ImagePlus } from "lucide-react";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { translate } from "@/shared/site/translate";
import { SiteButton } from "@/shared/site/localized-elements";
import { MediaPicker } from "@/modules/library/components/media-picker";
import { safeHref } from "./validation";

const toolbarButtonClass = (active = false) => `inline-flex size-9 shrink-0 items-center justify-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-40 ${active ? "bg-primary text-primary-foreground" : "text-muted hover:bg-secondary hover:text-foreground"}`;

const RichTextToolbar = ({ editor, disabled, onError, showHistory = true }: { editor: Editor | null; disabled: boolean; onError: (message: string) => void; showHistory?: boolean }) => {
  const { settings } = useSiteSettings();
  const selection = useEditorState({ editor, selector: ({ editor }) => ({
    bold: editor?.isActive("bold"), italic: editor?.isActive("italic"), underline: editor?.isActive("underline"),
    strike: editor?.isActive("strike"), heading2: editor?.isActive("heading", { level: 2 }), heading3: editor?.isActive("heading", { level: 3 }),
    bullet: editor?.isActive("bulletList"), ordered: editor?.isActive("orderedList"), quote: editor?.isActive("blockquote"),
    code: editor?.isActive("codeBlock"), link: editor?.isActive("link"),
  }) });
  const buttons = editor ? [
    { label: "Tebal", icon: Bold, active: selection?.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Miring", icon: Italic, active: selection?.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Garis bawah", icon: Underline, active: selection?.underline, run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "Coret", icon: Strikethrough, active: selection?.strike, run: () => editor.chain().focus().toggleStrike().run() },
    { label: "Heading 2", icon: Heading2, active: selection?.heading2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Heading 3", icon: Heading3, active: selection?.heading3, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: "Daftar berpoin", icon: List, active: selection?.bullet, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Daftar bernomor", icon: ListOrdered, active: selection?.ordered, run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Kutipan", icon: Quote, active: selection?.quote, run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "Blok kode", icon: SquareCode, active: selection?.code, run: () => editor.chain().focus().toggleCodeBlock().run() },
  ] : [];

  return (<>
    {buttons.map(({ label, icon: Icon, active, run }) => <SiteButton key={label} type="button" disabled={disabled} aria-label={label} title={label} aria-pressed={!!active} onClick={run}
      className={toolbarButtonClass(!!active)}><Icon size={18} aria-hidden="true" /></SiteButton>)}
    <SiteButton type="button" disabled={!editor || disabled} aria-label="Atur tautan" title="Atur tautan" aria-pressed={!!selection?.link} className={toolbarButtonClass(!!selection?.link)} onClick={() => {
      if (!editor) return;
      const input = window.prompt(translate("URL tautan (kosongkan untuk melepas tautan)", settings.language), editor.getAttributes("link").href || "");
      if (input === null) return;
      if (!input.trim()) { onError(""); editor.chain().focus().extendMarkRange("link").unsetLink().run(); return; }
      const href = safeHref(input.trim());
      if (!href) { onError("Gunakan tautan http, https, mailto, tel, atau path internal yang valid."); return; }
      onError(""); editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }}><Link2 size={18} aria-hidden="true" /></SiteButton>
    <MediaPicker triggerClassName={toolbarButtonClass()} disabled={!editor || disabled} label="Sisipkan gambar" icon={<ImagePlus size={18} aria-hidden="true" />} onSelect={(media) => {
      editor?.chain().focus().insertContent({ type: "image", attrs: { mediaId: media.id, alt: media.alt, align: "center", width: 100 } }).run();
    }} />
    {showHistory && <>
    <span aria-hidden="true" className="mx-1 h-5 border-l border-border" />
    <SiteButton type="button" disabled={!editor || disabled} aria-label="Urungkan perubahan" title="Urungkan perubahan" className={toolbarButtonClass()} onClick={() => editor?.chain().focus().undo().run()}><Undo2 size={18} aria-hidden="true" /></SiteButton>
    <SiteButton type="button" disabled={!editor || disabled} aria-label="Ulangi perubahan" title="Ulangi perubahan" className={toolbarButtonClass()} onClick={() => editor?.chain().focus().redo().run()}><Redo2 size={18} aria-hidden="true" /></SiteButton>
    </>}
  </>);
};

export { RichTextToolbar, toolbarButtonClass };
