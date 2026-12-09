import type { HomeSectionDto } from "@/modules/content";

type PublicAction = Extract<HomeSectionDto, { type: "hero" }>["data"]["cta"];
const publicNavigation = [
  { href: "/products", label: "Shop all" },
  { href: "/about", label: "About" },
  { href: "/lookbooks", label: "Lookbook" },
  { href: "/blog", label: "Stories" },
  { href: "/contact", label: "Contact" },
];
const publicActionHref = (action: PublicAction) => {
  if (action.target.kind === "external") return action.target.url;
  if (action.target.kind === "brand-story") return "/about";
  const label = action.label.trim().toLowerCase();
  if (/^(shop all|shop now|shop|all products|view all products)$/.test(label)) return "/products";
  if (/^(read about us|about|about us|tentang kami)$/.test(label)) return "/about";
  if (/^(stories|all stories|read stories|artikel)$/.test(label)) return "/blog";
  if (/^(lookbook|lookbooks|view lookbook)$/.test(label)) return "/lookbooks";
  if (/^(contact|contact us|kontak)$/.test(label)) return "/contact";
  const section = action.target.sectionId;
  if (/^(collection|products|featured-products|shop|lifestyle)$/.test(section)) return "/products";
  if (/^(about|intro)$/.test(section)) return "/about";
  if (/^(story|stories|blog)$/.test(section)) return "/blog";
  if (/^lookbooks?$/.test(section)) return "/lookbooks";
  if (/^contact$/.test(section)) return "/contact";
  return `/#${section}`;
};

export { publicNavigation, publicActionHref };
