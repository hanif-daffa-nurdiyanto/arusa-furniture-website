import type { RichDocument, RichNode } from "./types";
import { parseRichText } from "./validation";

const toRichDocument = (value: unknown): RichDocument => parseRichText(typeof value === "string"
  ? { type: "doc", content: [{ type: "paragraph", ...(value.length > 0 && { content: [{ type: "text", text: value }] }) }] }
  : value);

const hasRichContent = (document: RichDocument) => {
  const hasContent = (node: RichNode): boolean => !!node.text?.trim() || ["horizontalRule", "image"].includes(node.type) || !!node.content?.some(hasContent);
  return document.content.some(hasContent);
};

const richDocumentSignature = (value: unknown) => {
  const document = toRichDocument(value);
  const canonicalize = (node: RichNode): RichNode => ({
    ...node,
    ...(node.marks && { marks: [...node.marks].sort((a, b) => a.type.localeCompare(b.type)) }),
    ...(node.content && { content: node.content.map(canonicalize) }),
  });
  return JSON.stringify(canonicalize(document));
};

const richTextMediaIds = (document: RichDocument): string[] => {
  const collect = (node: RichNode): string[] => [...(node.type === "image" && node.attrs?.mediaId ? [node.attrs.mediaId] : []), ...(node.content?.flatMap(collect) || [])];
  return [...new Set(document.content.flatMap(collect))];
};

export { richTextMediaIds, toRichDocument, hasRichContent, richDocumentSignature };
