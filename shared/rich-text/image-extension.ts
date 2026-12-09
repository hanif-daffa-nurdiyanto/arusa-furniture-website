import { imageNodeView } from "./image-node-view";
import { Node } from "@tiptap/core";

const RichTextImage = Node.create({
  name: "image",
  group: "block",
  atom: true,
  draggable: true,
  addNodeView: () => imageNodeView,
  addAttributes: () => ({ mediaId: { default: null }, alt: { default: "" }, align: { default: "center" }, width: { default: 100 } }),
  // Images can only be inserted through the media picker, not pasted from arbitrary HTML.
  parseHTML: () => [],
  renderHTML: ({ node }) => ["img", {
    src: `/api/library-media/${encodeURIComponent(node.attrs.mediaId)}/content`,
    alt: node.attrs.alt,
    "data-align": node.attrs.align,
    style: `width: ${node.attrs.width}%`,
  }],
});

export { RichTextImage };
