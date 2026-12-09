import type { RichDocument, RichNode } from "./types";

const EMPTY_DOCUMENT: RichDocument = { type: "doc", content: [{ type: "paragraph" }] };
const safeHref = (value: unknown): string | null => {
  if (typeof value !== "string" || value.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? value : null;
  } catch { return null; }
};

const parseRichText = (value: unknown): RichDocument => {
  let count = 0;
  let characters = 0;
  const blocks = ["paragraph", "heading", "bulletList", "orderedList", "blockquote", "codeBlock", "horizontalRule", "image"];
  const fail = (): never => { throw new Error("Format rich text tidak valid atau melewati batas 80.000 karakter, 2.000 node, atau 20 tingkat."); };
  const visit = (raw: unknown, parent: string, depth: number): RichNode => {
    if (++count > 2000 || depth > 20 || !raw || typeof raw !== "object") return fail();
    const node = raw as Record<string, unknown>;
    const type = typeof node.type === "string" ? node.type : "";
    const allowed = parent === "root" ? ["doc"] : ["doc", "blockquote", "listItem"].includes(parent) ? blocks : ["bulletList", "orderedList"].includes(parent) ? ["listItem"] : parent === "codeBlock" ? ["text"] : ["text", "hardBreak"];
    if (!allowed.includes(type)) return fail();
    if (type === "text") {
      if (typeof node.text !== "string" || node.text.length === 0) return fail();
      characters += node.text.length;
      if (characters > 80_000 || node.content !== undefined) return fail();
      const marks = node.marks === undefined ? [] : node.marks;
      if (!Array.isArray(marks) || marks.length > 8 || (parent === "codeBlock" && marks.length > 0)) return fail();
      const cleanMarks = marks.map((rawMark: unknown) => {
        if (!rawMark || typeof rawMark !== "object" || !("type" in rawMark)) return fail();
        const mark = rawMark as { type: unknown; attrs?: { href?: unknown } };
        if (typeof mark.type !== "string" || !["bold", "italic", "underline", "strike", "code", "link"].includes(mark.type)) return fail();
        if (mark.type !== "link") return { type: mark.type };
        const href = safeHref(mark.attrs?.href);
        if (!href) return fail();
        return { type: "link", attrs: { href } };
      });
      return { type, text: node.text, ...(cleanMarks.length > 0 && { marks: cleanMarks }) };
    }
    if (node.text !== undefined || node.marks !== undefined) return fail();
    if (type === "image") {
      const attrs = node.attrs as Record<string, unknown> | undefined;
      const mediaId = attrs?.mediaId;
      const alt = attrs?.alt ?? "";
      const align = attrs?.align ?? "center";
      const width = attrs?.width ?? 100;
      if (node.content !== undefined || typeof mediaId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mediaId)
        || typeof alt !== "string" || alt.length > 500 || !["left", "center", "right"].includes(String(align))
        || !Number.isInteger(width) || Number(width) < 10 || Number(width) > 100) return fail();
      return { type, attrs: { mediaId, alt, align: align as "left" | "center" | "right", width: Number(width) } };
    }
    if (["hardBreak", "horizontalRule"].includes(type)) {
      if (node.content !== undefined) return fail();
      return { type };
    }
    const children = node.content ?? [];
    if (!Array.isArray(children)) return fail();
    const content = children.map((child) => visit(child, type, depth + 1));
    if (["doc", "blockquote", "listItem", "bulletList", "orderedList"].includes(type) && content.length === 0) return fail();
    if (type === "listItem" && content[0]?.type !== "paragraph") return fail();
    const attrs = node.attrs as Record<string, unknown> | undefined;
    if (type === "heading") {
      if (attrs?.level !== 2 && attrs?.level !== 3) return fail();
      return { type, attrs: { level: attrs.level }, ...(content.length > 0 && { content }) };
    }
    if (type === "orderedList") {
      const start = attrs?.start ?? 1;
      if (!Number.isSafeInteger(start) || Number(start) < 1 || Number(start) > 1_000_000) return fail();
      return { type, attrs: { start: Number(start) }, content };
    }
    return { type, ...(type === "codeBlock" && { attrs: { language: null } }), ...(content.length > 0 && { content }) };
  };
  return visit(value, "root", 0) as RichDocument;
};

export { EMPTY_DOCUMENT, safeHref, parseRichText };
