const detailDescription = "There are multiples of high quality pieces, with styles that transition from classic to contemporary. An exclusive selection of lampshades, vases, murals, pillows, paintings and many gifts to compose great projects. In order selection, a mix of basic style, stricter customization and more compact dimensions, composing sophisticated and exclusive environments.";

type ReaderStory = {
  id: string;
  title: string;
  excerpt: string;
  image: { src: string; mobileSrc?: string; alt: string; mobileAlt?: string };
};

// Temporary editorial copy, not transcribed Figma text. Replace during copy review/CMS integration.
const readerStories: ReaderStory[] = [
  { id: "considered-spaces", title: "Spaces with a personal touch", excerpt: "Thoughtful furniture, familiar textures and a few treasured objects bring a room together. Explore the details that make a space feel personal.", image: { src: "/arusa/images/reader-story-feature.png", mobileSrc: "/arusa/images/reader-story-mobile-feature.png", alt: "Navy sofa with cream cushions beside a brass side table", mobileAlt: "A sunlit showroom with upholstered lounge chairs" } },
  { id: "quiet-moments", title: "A place for quiet moments", excerpt: "Soft fabrics and warm tones make room for a slower start. A bedroom can be a simple collection of things that feel good to live with.", image: { src: "/arusa/images/intro-right-middle.png", alt: "A bedroom with neutral textiles and indoor plants" } },
  { id: "light-and-form", title: "Light, colour and form", excerpt: "Glass pendants and contrasting materials bring character to a living space. Small details can change the feeling of a whole room.", image: { src: "/arusa/images/reader-story-02.png", alt: "Coloured glass pendant lights above lounge seating" } },
  { id: "everyday-colour", title: "Colour for everyday living", excerpt: "Blue seating, green plants and a warm accent create a relaxed setting. Build a room around the pieces you enjoy every day.", image: { src: "/arusa/images/reader-story-03.png", alt: "Blue modular sofa with orange cushions and houseplants" } },
];

const newsletterContent = {
  title: "Stay inspired",
  description: "Discover new pieces, considered spaces and stories from Arusa.",
};

// Only existing section anchors are included until CMS pages and external URLs are defined.
const footerNavigation = [
  { title: "Explore", links: [{ label: "Shop all", href: "#collection" }, { label: "Lookbook", href: "#lookbook" }, { label: "Product highlight", href: "#highlight-title" }] },
  { title: "Arusa", links: [{ label: "About us", href: "#about" }, { label: "Details", href: "#details" }, { label: "Reader stories", href: "#stories" }, { label: "Newsletter", href: "#newsletter" }] },
];

export { detailDescription, readerStories, newsletterContent, footerNavigation };
export type { ReaderStory };
