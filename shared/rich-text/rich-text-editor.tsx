"use client";

import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { RichTextImageControls } from "./rich-text-image-controls";
import { RichTextToolbar } from "./rich-text-toolbar";
import { RichTextFloatingToolbar } from "./rich-text-floating-toolbar";
import { translate } from "@/shared/site/translate";
import { SiteText } from "@/shared/site/site-text";
import { useEffect, useId, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { RichTextImage } from "./image-extension";
import type { RichDocument } from "./types";

const RichTextEditor = ({ value, onChange, disabled = false, className = "", label = "Isi artikel" }: { value: RichDocument; onChange: (value: RichDocument) => void; disabled?: boolean; className?: string; label?: string }) => {
  const labelId = useId();
  const imageOptions = useRef<HTMLDivElement>(null);
  const { settings } = useSiteSettings();
  const [error, setError] = useState("");
  const editor = useEditor({
    extensions: [RichTextImage, StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: false, linkOnPaste: false } })],
    content: value,
    immediatelyRender: false,
    editable: !disabled,
    editorProps: { attributes: { class: "rich-text", role: "textbox", "aria-multiline": "true", "aria-labelledby": labelId } },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichDocument),
  });
  const selection = useEditorState({ editor, selector: ({ editor }) => ({
    image: editor?.isActive("image"),
  }) });
  useEffect(() => { editor?.setEditable(!disabled); }, [disabled, editor]);


  return (
    <div className={`flex flex-col ${className}`}>
      <p id={labelId} className="mb-2 text-sm font-medium"><SiteText text={label} /></p>
      <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-border bg-background">
        <div role="group" aria-label="Format artikel" className="flex flex-wrap items-center gap-1 border-b border-border p-2">
          <RichTextToolbar editor={editor} disabled={disabled} onError={setError} />
        </div>
        {selection?.image && editor && <div ref={imageOptions} role="group" aria-label={translate("Pengaturan gambar", settings.language)} className="flex flex-wrap items-center gap-2 border-b border-border p-2">
          <RichTextImageControls editor={editor} disabled={disabled} />
        </div>}
        {!editor && <p role="status" className="p-4 text-sm text-muted"><SiteText text={"Memuat editor…"} /></p>}
        <RichTextFloatingToolbar imageOptions={imageOptions} editor={editor} disabled={disabled} onError={setError} />
        <EditorContent editor={editor} className="rich-text-editor-content flex flex-1 flex-col" />
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-700"><SiteText text={error} /></p>}
    </div>
  );
};

export { RichTextEditor };
