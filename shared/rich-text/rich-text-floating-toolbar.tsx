"use client";

import type { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { RefObject } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSiteSettings } from "@/shared/site/site-settings-provider";
import { siteThemeStyle } from "@/shared/site/site-config";
import { translate } from "@/shared/site/translate";
import { RichTextImageControls } from "./rich-text-image-controls";
import { RichTextToolbar } from "./rich-text-toolbar";
import { floatingToolbarPosition } from "./toolbar-position";

type Anchor = { x: number; top: number; bottom: number; context: boolean; mode: "text" | "image" };

const RichTextFloatingToolbar = ({ editor, disabled, onError, imageOptions }: { editor: Editor | null; disabled: boolean; onError: (message: string) => void; imageOptions: RefObject<HTMLDivElement | null> }) => {
  const { settings } = useSiteSettings();
  const panel = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const contextOpen = useRef(false);

  useEffect(() => {
    if (!editor || disabled) return;
    const element = editor.view.dom;
    let frame = 0;
    let selecting = false;
    let dismissedSelection = "";
    const close = () => { contextOpen.current = false; setAnchor(null); };
    const hasDialog = () => !!panel.current?.querySelector("dialog[open]");
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (contextOpen.current || selecting || hasDialog()) return;
        const { selection } = editor.state;
        if (`${selection.from}:${selection.to}` === dismissedSelection) { setAnchor(null); return; }
        if (selection instanceof NodeSelection && selection.node.type.name === "image") {
          const active = document.activeElement;
          if (!editor.isFocused && !panel.current?.contains(active) && !imageOptions.current?.contains(active)) { setAnchor(null); return; }
          const header = imageOptions.current;
          const bounds = header?.getBoundingClientRect();
          const viewport = { width: window.innerWidth, height: window.innerHeight };
          const fullyVisible = !!bounds && bounds.width > 0 && bounds.height > 0 && bounds.top >= 0 && bounds.left >= 0 && bounds.bottom <= viewport.height && bounds.right <= viewport.width;
          const coveringElement = fullyVisible && bounds ? document.elementsFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2).find((element) => !panel.current?.contains(element)) : null;
          if (fullyVisible && coveringElement && header?.contains(coveringElement)) { setAnchor(null); return; }
          const image = editor.view.nodeDOM(selection.from);
          if (!(image instanceof Element)) { setAnchor(null); return; }
          const rect = image.getBoundingClientRect();
          if (rect.bottom <= 0 || rect.top >= viewport.height || rect.right <= 0 || rect.left >= viewport.width) { setAnchor(null); return; }
          setAnchor({ x: rect.left + rect.width / 2, top: Math.max(8, rect.top), bottom: Math.min(viewport.height - 8, rect.bottom), context: false, mode: "image" });
          return;
        }
        if (!editor.isFocused || !(selection instanceof TextSelection) || selection.empty || !editor.state.doc.textBetween(selection.from, selection.to).trim()) {
          setAnchor(null); return;
        }
        const domSelection = window.getSelection();
        if (!domSelection?.rangeCount || !domSelection.anchorNode || !element.contains(domSelection.anchorNode)) { setAnchor(null); return; }
        const rect = domSelection.getRangeAt(0).getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) { setAnchor(null); return; }
        setAnchor({ x: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom, context: false, mode: "text" });
      });
    };
    const contextMenu = (event: MouseEvent) => {
      event.preventDefault();
      const position = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
      if (!position) return;
      contextOpen.current = true;
      dismissedSelection = "";
      if (event.target instanceof HTMLImageElement) {
        editor.chain().focus().setNodeSelection(editor.view.posAtDOM(event.target, 0)).run();
      }
      const { from, to } = editor.state.selection;
      // Keep the highlighted range when right-clicking inside it.
      if (position.pos < from || position.pos > to || editor.state.selection.empty) editor.chain().focus().setTextSelection(position.pos).run();
      setAnchor({ x: event.clientX, top: event.clientY, bottom: event.clientY, context: true, mode: editor.isActive("image") ? "image" : "text" });
    };
    const pointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (panel.current?.contains(event.target)) return;
      close();
      selecting = element.contains(event.target);
    };
    const pointerUp = () => { selecting = false; update(); };
    const keyDown = (event: KeyboardEvent) => {
      if (hasDialog()) return;
      if (event.key === "Escape") {
        const { from, to } = editor.state.selection;
        dismissedSelection = `${from}:${to}`;
        cancelAnimationFrame(frame);
        if (panel.current?.contains(document.activeElement)) editor.commands.focus();
        close(); return;
      }
      if (element.contains(event.target as Node)) { contextOpen.current = false; update(); }
    };
    const focusIn = (event: FocusEvent) => {
      if (event.target instanceof Node && !element.contains(event.target) && !panel.current?.contains(event.target)) close();
    };
    const scroll = () => {
      if (hasDialog()) return;
      if (contextOpen.current) close(); else update();
    };
    element.addEventListener("contextmenu", contextMenu);
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("pointerup", pointerUp);
    document.addEventListener("keydown", keyDown);
    document.addEventListener("focusin", focusIn);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", scroll);
    editor.on("selectionUpdate", update);
    editor.on("transaction", update);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("contextmenu", contextMenu);
      document.removeEventListener("pointerdown", pointerDown);
      document.removeEventListener("pointerup", pointerUp);
      document.removeEventListener("keydown", keyDown);
      document.removeEventListener("focusin", focusIn);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", scroll);
      editor.off("selectionUpdate", update);
      editor.off("transaction", update);
    };
  }, [editor, disabled, imageOptions]);

  useLayoutEffect(() => {
    if (!anchor || !panel.current) return;
    const rect = panel.current.getBoundingClientRect();
    const position = floatingToolbarPosition(anchor, { width: rect.width, height: rect.height }, { width: window.innerWidth, height: window.innerHeight });
    panel.current.style.left = `${position.left}px`;
    panel.current.style.top = `${position.top}px`;
  }, [anchor]);

  if (!editor) return null;
  return createPortal(
    <div ref={panel} role="group" aria-label={translate(anchor?.mode === "image" ? "Pengaturan gambar" : "Format teks pilihan", settings.language)} aria-hidden={!anchor || disabled}
      className={`cms-theme fixed z-50 flex w-max max-w-[calc(100vw-1rem)] flex-wrap items-center gap-1 rounded-lg border border-border bg-surface p-2 text-foreground shadow-lg sm:max-w-xl ${!anchor || disabled ? "invisible pointer-events-none" : ""}`}
      style={siteThemeStyle()}
      onMouseDown={(event) => {
        // Mouse controls retain the editor selection; dialog fields keep their native focus.
        if (event.target instanceof Element && event.target.closest("button") && !event.target.closest("dialog")) event.preventDefault();
      }}>
      {anchor?.mode === "image" ? <RichTextImageControls editor={editor} disabled={disabled} /> : <RichTextToolbar editor={editor} disabled={disabled} onError={onError} showHistory={false} />}
    </div>, document.body,
  );
};

export { RichTextFloatingToolbar };
