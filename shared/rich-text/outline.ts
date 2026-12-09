import type { RichDocument, RichNode } from "./types";
type RichHeading = { key: string; id: string; title: string };
const richTextOutline = (document: RichDocument): RichHeading[] => {
  const result: RichHeading[] = [];
  const text = (node: RichNode): string => node.type === "hardBreak" ? " " : node.text || node.content?.map(text).join("") || "";
  const visit = (node: RichNode, key: string) => {
    if (node.type === "heading" && node.attrs?.level === 2) {
      const title = text(node).replace(/\s+/g, " ").trim();
      if (title) result.push({ key, id: `article-section-${result.length + 1}`, title });
    }
    node.content?.forEach((child, index) => visit(child, `${key}-${index}`));
  };
  document.content.forEach((node, index) => visit(node, `node-${index}`));
  return result;
};
export { richTextOutline };
export type { RichHeading };
