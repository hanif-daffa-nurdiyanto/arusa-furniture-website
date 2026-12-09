import type { RichDocument, RichNode } from "@/shared/rich-text/types";
import { parseRichText } from "@/shared/rich-text/validation";

const paragraph = (text: string): RichNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const heading = (text: string, level: 2 | 3 = 2): RichNode => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
const list = (items: string[]): RichNode => ({ type: "bulletList", content: items.map((item) => ({ type: "listItem", content: [paragraph(item)] })) });
const linkParagraph = (text: string, label: string, href: string): RichNode => ({ type: "paragraph", content: [{ type: "text", text }, { type: "text", text: label, marks: [{ type: "link", attrs: { href } }] }] });
const document = (...content: RichNode[]): RichDocument => parseRichText({ type: "doc", content });

export { paragraph, heading, list, linkParagraph, document };
