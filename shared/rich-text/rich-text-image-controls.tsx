"use client";

import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import { SiteButton } from "@/shared/site/localized-elements";
import { SiteText } from "@/shared/site/site-text";
import { toolbarButtonClass } from "./rich-text-toolbar";

const RichTextImageControls = ({ editor, disabled }: { editor: Editor; disabled: boolean }) => {
  const attrs = useEditorState({ editor, selector: ({ editor }) => editor.getAttributes("image") });
  return (<>
    {([{ align: "left", label: "Rata kiri", icon: AlignLeft }, { align: "center", label: "Rata tengah", icon: AlignCenter }, { align: "right", label: "Rata kanan", icon: AlignRight }] as const).map(({ align, label, icon: Icon }) => (
      <SiteButton key={align} type="button" disabled={disabled} title={label} aria-label={label} aria-pressed={attrs.align === align} className={toolbarButtonClass(attrs.align === align)} onClick={() => editor.chain().focus().updateAttributes("image", { align }).run()}><Icon size={18} aria-hidden="true" /></SiteButton>
    ))}
    <label className="ml-2 flex flex-wrap items-center gap-2 text-sm"><SiteText text="Lebar gambar" />
      <input type="range" min="10" max="100" step="1" value={attrs.width || 100} disabled={disabled} onChange={(event) => editor.commands.updateAttributes("image", { width: Number(event.target.value) })} className="rich-image-width" />
      <span className="min-w-10 tabular-nums">{attrs.width || 100}%</span>
    </label>
  </>);
};

export { RichTextImageControls };
