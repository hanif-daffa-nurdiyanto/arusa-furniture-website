import { LandingMotion, MotionReveal } from "./landing-motion";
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
  return <LandingMotion>
    <main id="site:main" className="min-h-screen bg-arusa-white font-arusa-body text-arusa-stormy">
      <a href={`#${homeId}`} className="sr-only z-30 rounded-arusa-button bg-arusa-linen px-6 py-3 focus:not-sr-only focus:absolute focus:top-16 focus:left-4">Skip to content</a>
      {home.sections.map((section) => {
        switch (section.type) {
          case "hero": return <section key={section.id} id={section.id} aria-labelledby="hero:title" className="relative isolate h-175.25 overflow-hidden bg-arusa-stormy text-arusa-white md:h-184.25"><HeroVideo src={section.data.video.src} poster={section.data.video.poster} /><HomeHeader site={site} homeId={homeId} brand={brand} /><div className="relative z-10 mx-auto flex w-full max-w-194.25 flex-col items-center gap-12 px-4 pt-70 text-center md:pt-57.75"><MotionReveal delay={0.1} distance={24}><ArusaHeading as="h1" size="hero" id="hero:title"><ContentHeading parts={section.data.heading} /></ArusaHeading></MotionReveal><MotionReveal delay={0.24} distance={12}><ContentAction action={section.data.cta} brand={brand} variant="filled" /></MotionReveal></div></section>;
          case "intro": return <BrandIntro key={section.id} section={section} />;
          case "featured-products": return <MotionReveal key={section.id}><FeaturedProducts section={section} products={selectProducts(section.data.productIds, content.products, site.locale)} brand={brand} /></MotionReveal>;
          case "product-highlight": { const product = content.products.find((item) => item.id === section.data.productId)!; return <MotionReveal key={section.id}><ProductHighlight section={section} product={toProductCard(product, site.locale)} description={product.description} /></MotionReveal>; }
          case "lifestyle": return <MotionReveal key={section.id}><LifestyleScene section={section} products={selectProducts(section.data.productIds, content.products, site.locale)} /></MotionReveal>;
          case "lookbook": { const book = content.lookbooks.find((item) => item.id === section.data.lookbookId)!; return <MotionReveal key={section.id}><LookbookSection section={section} book={book} products={selectProducts(book.productIds, content.products, site.locale)} brand={brand} /></MotionReveal>; }
          case "details": return <MotionReveal key={section.id}><DetailSection section={section} /></MotionReveal>;
          case "stories": return <MotionReveal key={section.id}><ReaderStories section={section} featured={content.stories.find((item) => item.id === section.data.featuredStoryId)!} stories={section.data.storyIds.map((id) => content.stories.find((item) => item.id === id)!)} /></MotionReveal>;
          case "newsletter": return <MotionReveal key={section.id}><NewsletterSection section={section} /></MotionReveal>;
        }
      })}
    </main>
    <MotionReveal distance={12}><HomeFooter site={site} homeId={homeId} brand={brand} /></MotionReveal>
  </LandingMotion>;
};
export { HomePage };
