import type { ProductCardData } from "@/modules/catalog";
import type { ProductDto } from "@/modules/content";
import type { HomeContent, SectionOf } from "../types";
import manifest from "@/shared/assets/arusa-manifest.json";
import { brandStory, featuredProducts, introImages } from "./home-content";
import { lifestyleProducts, lookbookProducts, lookbook, productHighlight } from "./lookbook-content";
import { readerStories, detailDescription, newsletterContent, footerNavigation } from "./editorial-content";

// Public repository content only: this default never reads CMS drafts or impersonates a release.
const image = (src: string, alt = "", decorative = true) => {
  const asset = Object.values(manifest.images).find((item) => item.src === src);
  if (!asset) throw new Error("Starter image is missing from the asset manifest.");
  return { src, width: asset.width, height: asset.height, alt: decorative ? "" : alt, decorative };
};
const responsive = (src: string, alt = "", mobileSrc = src, mobileAlt = alt, decorative = true) => ({ desktop: image(src, alt, decorative), mobile: image(mobileSrc, mobileAlt, decorative) });
const action = (label: string, sectionId: string) => ({ label, target: { kind: "section" as const, sectionId } });
const heading = (text: string) => [{ text, italic: false }];
const productsFor = (group: string, products: ProductCardData[]): ProductDto[] => products.map((product) => ({ id: `${group}-${product.id}`, slug: `${group}-${product.id}`, name: product.name, description: "", price: { kind: "display", label: product.priceLabel }, image: image(product.image.src, product.image.alt, false) }));
const featured = productsFor("featured", featuredProducts);
const lifestyle = productsFor("lifestyle", lifestyleProducts);
const collection = productsFor("lookbook", lookbookProducts);
const stories = readerStories.map((story) => ({ id: story.id, slug: story.id, title: story.title, excerpt: story.excerpt, body: [story.excerpt], image: responsive(story.image.src, story.image.alt, story.image.mobileSrc, story.image.mobileAlt, false) }));
const logo = (position: "header" | "footer") => ({
  desktop: { src: `/arusa/vectors/logo-${position}-desktop.svg`, width: position === "header" ? 117.252 : 1359, height: position === "header" ? 19 : 220.218, alt: "Arusa", decorative: false },
  mobile: { src: `/arusa/vectors/logo-${position}-mobile.svg`, width: position === "header" ? 117.252 : 343, height: position === "header" ? 19 : 56, alt: "Arusa", decorative: false },
});
const introSlots = Object.fromEntries(introImages.map((slot) => [slot.id, responsive(slot.src)])) as SectionOf<"intro">["data"]["images"];
const starterContent: HomeContent = {
  schemaVersion: 1,
  site: { name: "Arusa", locale: "en", seo: { title: "Arusa | Timeless furniture", description: "Seamless furniture with natural fabrics. Explore timeless pieces and considered details from Arusa." }, logos: { header: logo("header"), footer: logo("footer") }, navigation: [action("Shop all", "collection"), action("About", "about"), action("Lookbook", "lookbook"), action("Stories", "stories")], footerGroups: footerNavigation.map((group) => ({ title: group.title, links: group.links.map((link) => action(link.label, link.href.slice(1))) })) },
  products: [...featured, ...lifestyle, ...collection],
  stories,
  lookbooks: [{ id: "starter-lookbook", slug: "lookbook", title: "Lookbook", description: lookbook.description, image: responsive(lookbook.image.src, lookbook.image.alt, undefined, undefined, false), metadata: lookbook.metadata, productIds: collection.map((product) => product.id) }],
  home: { sections: [
    { id: "home", type: "hero", enabled: true, data: { heading: [{ text: "Seamless ", italic: false }, { text: "furniture", italic: true }, { text: " with natural fabrics", italic: false }], video: manifest.videos[0], cta: action("Shop all", "collection") } },
    { id: "about", type: "intro", enabled: true, data: { heading: [{ text: "Creating ", italic: false }, { text: "perfect", italic: true }, { text: " lines and imposing presence", italic: false }], description: brandStory.description, images: introSlots, cta: { label: "Read about us", target: { kind: "brand-story" } } } },
    { id: "collection", type: "featured-products", enabled: true, data: { title: "Enjoy our feature products", productIds: featured.map((product) => product.id), cta: action("Shop all", "collection") } },
    { id: "highlight-title", type: "product-highlight", enabled: true, data: { title: productHighlight.title, description: productHighlight.description, image: responsive(productHighlight.image.src, productHighlight.image.alt, undefined, undefined, false), productId: featured[2].id } },
    { id: "lifestyle", type: "lifestyle", enabled: true, data: { image: responsive("/arusa/images/lifestyle-background.png"), productIds: lifestyle.map((product) => product.id) } },
    { id: "lookbook", type: "lookbook", enabled: true, data: { lookbookId: "starter-lookbook", cta: action("Shop all", "collection") } },
    { id: "details", type: "details", enabled: true, data: { heading: heading("Every detail matter"), eyebrow: "We are specialized in adornments, that bring charm to any environment.", description: detailDescription, images: { main: responsive("/arusa/images/details-main.png"), secondaryTop: responsive("/arusa/images/details-secondary-top.png"), secondaryBottom: responsive("/arusa/images/details-secondary-bottom.png"), panorama: responsive("/arusa/images/details-panorama.png"), inset: image("/arusa/images/details-inset.png") } } },
    { id: "stories", type: "stories", enabled: true, data: { title: "Reader stories", featuredStoryId: stories[0].id, storyIds: stories.slice(1).map((story) => story.id) } },
    { id: "newsletter", type: "newsletter", enabled: true, data: { heading: heading(newsletterContent.title), description: newsletterContent.description, background: responsive("/arusa/images/newsletter-background.png"), label: "Email address", placeholder: "you@example.com", buttonLabel: "Subscribe", mode: "demo" } },
  ] },
};
export { starterContent };
