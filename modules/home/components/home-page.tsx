import { ArusaHeading } from "@/shared/ui";
import type { HomeContent, BrandContent } from "../types";
import { selectProducts, toProductCard } from "../content-adapter";
import { ContentHeading } from "./content-heading";
import { ContentAction } from "./content-action";
import { HeroVideo } from "./hero-video";
import { HomeHeader } from "./home-header";
import { BrandIntro } from "./brand-intro";
import { FeaturedProducts } from "./featured-products";
import { ProductHighlight } from "./product-highlight";
import { LifestyleScene } from "./lifestyle-scene";
import { LookbookSection } from "./lookbook-section";
import { DetailSection } from "./detail-section";
import { ReaderStories } from "./reader-stories";
import { NewsletterSection } from "./newsletter-section";
import { HomeFooter } from "./home-footer";

const HomePage = ({ content }: { content: HomeContent }) => {
  const { site, home } = content;
  const intro = home.sections.find((section) => section.type === "intro");
  const brand: BrandContent | undefined = intro && { title: intro.data.heading.map((part) => part.text).join(""), description: intro.data.description };
  const homeId = home.sections[0].id;
  return <>
    <main id="site:main" className="min-h-screen bg-arusa-white font-arusa-body text-arusa-stormy">
      <a href={`#${homeId}`} className="sr-only z-30 rounded-arusa-button bg-arusa-linen px-6 py-3 focus:not-sr-only focus:absolute focus:top-16 focus:left-4">Skip to content</a>
      {home.sections.map((section) => {
        switch (section.type) {
          case "hero": return <section key={section.id} id={section.id} aria-labelledby="hero:title" className="relative isolate h-175.25 overflow-hidden bg-arusa-stormy text-arusa-white md:h-184.25"><HeroVideo src={section.data.video.src} poster={section.data.video.poster} /><HomeHeader site={site} homeId={homeId} brand={brand} /><div className="relative z-10 mx-auto flex w-full max-w-194.25 flex-col items-center gap-12 px-4 pt-70 text-center md:pt-57.75"><ArusaHeading as="h1" size="hero" id="hero:title"><ContentHeading parts={section.data.heading} /></ArusaHeading><ContentAction action={section.data.cta} brand={brand} variant="filled" /></div></section>;
          case "intro": return <BrandIntro key={section.id} section={section} />;
          case "featured-products": return <FeaturedProducts key={section.id} section={section} products={selectProducts(section.data.productIds, content.products, site.locale)} brand={brand} />;
          case "product-highlight": { const product = content.products.find((item) => item.id === section.data.productId)!; return <ProductHighlight key={section.id} section={section} product={toProductCard(product, site.locale)} description={product.description} />; }
          case "lifestyle": return <LifestyleScene key={section.id} section={section} products={selectProducts(section.data.productIds, content.products, site.locale)} />;
          case "lookbook": { const book = content.lookbooks.find((item) => item.id === section.data.lookbookId)!; return <LookbookSection key={section.id} section={section} book={book} products={selectProducts(book.productIds, content.products, site.locale)} brand={brand} />; }
          case "details": return <DetailSection key={section.id} section={section} />;
          case "stories": return <ReaderStories key={section.id} section={section} featured={content.stories.find((item) => item.id === section.data.featuredStoryId)!} stories={section.data.storyIds.map((id) => content.stories.find((item) => item.id === id)!)} />;
          case "newsletter": return <NewsletterSection key={section.id} section={section} />;
        }
      })}
    </main>
    <HomeFooter site={site} homeId={homeId} brand={brand} />
  </>;
};
export { HomePage };
