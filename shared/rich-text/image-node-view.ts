import type { NodeViewRenderer } from "@tiptap/core";

const imageNodeView: NodeViewRenderer = ({ node }) => {
  const dom = document.createElement("span");
  dom.className = "image-frame rich-text-node-image object-contain";
  dom.contentEditable = "false";
  dom.draggable = true;
  dom.style.setProperty("--image-frame-ratio", "3 / 2");
  const image = document.createElement("img");
  image.className = "image-frame-content";
  image.draggable = false;
  Object.assign(image.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
  const skeleton = document.createElement("span");
  skeleton.className = "image-skeleton";
  skeleton.setAttribute("aria-hidden", "true");
  const icon = document.createElement("span");
  icon.className = "image-placeholder-icon";
  skeleton.append(icon);
  dom.append(image, skeleton);
  const onLoad = () => {
    dom.dataset.state = "loaded";
    dom.setAttribute("aria-busy", "false");
    dom.style.setProperty("--image-frame-ratio", `${image.naturalWidth} / ${image.naturalHeight}`);
  };
  const onError = () => { dom.dataset.state = "error"; dom.setAttribute("aria-busy", "false"); };
  image.addEventListener("load", onLoad);
  image.addEventListener("error", onError);
  let source = "";
  const apply = (attrs: typeof node.attrs) => {
    dom.style.width = `${attrs.width}%`;
    dom.dataset.align = attrs.align;
    image.alt = attrs.alt || "";
    const next = `/api/library-media/${encodeURIComponent(attrs.mediaId)}/content`;
    if (source === next) return;
    source = next;
    dom.dataset.state = "loading";
    dom.setAttribute("aria-busy", "true");
    dom.style.setProperty("--image-frame-ratio", "3 / 2");
    image.src = source;
    if (image.complete && image.naturalWidth > 0) onLoad();
  };
  apply(node.attrs);
  return {
    dom,
    update: (updated) => { if (updated.type !== node.type) return false; apply(updated.attrs); return true; },
    ignoreMutation: (mutation) => mutation.type !== "selection",
    destroy: () => { image.removeEventListener("load", onLoad); image.removeEventListener("error", onError); },
  };
};
export { imageNodeView };
