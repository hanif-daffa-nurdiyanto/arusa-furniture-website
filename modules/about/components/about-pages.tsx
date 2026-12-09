import { getHomeContent } from "@/modules/home/server/home-content";
import { starterContent } from "@/modules/home/data/starter-content";
import { ContentImage } from "@/shared/ui/content-image";
import { SiteText } from "@/shared/site/site-text";
import { requireCmsSession } from "@/modules/auth";
import { RichTextContent } from "@/shared/rich-text/rich-text-content";
import { hasRichContent } from "@/shared/rich-text/document";
import { getAboutContent } from "../server/about-service";
import { AboutEditor } from "./about-editor";

const AboutPage = async () => {
  const { content, status } = await getAboutContent();
  const state = await getHomeContent();
  const home = state.status === "unavailable" ? starterContent : state.content;
  const intro = home.home.sections.find((section) => section.type === "intro");
  return (
    <article className="space-y-12">
      <header className="arusa-page-header"><p className="arusa-page-eyebrow">Arusa / About</p><h1 className="arusa-page-title">A considered space.<br /><em>A lasting story.</em></h1></header>
      {status === "PUBLISHED" && hasRichContent(content) ? <RichTextContent content={content} /> : <div className="grid items-center gap-12 md:grid-cols-2 lg:gap-24">{intro && <><div className="relative aspect-4/5 overflow-hidden"><ContentImage image={intro.data.images["top-center"]} sizes="(min-width: 768px) 50vw, 100vw" /></div><div className="space-y-8"><h2 className="font-arusa-display text-4xl leading-tight sm:text-5xl">{intro.data.heading.map((part) => part.text).join("")}</h2><p className="text-base leading-8 text-muted">{intro.data.description}</p></div></>}{!intro && <p className="text-muted"><SiteText text="Profil dan cerita kami akan segera hadir." /></p>}</div>}
    </article>
  );
};
const CmsAboutPage = async () => {
  await requireCmsSession();
  return <AboutEditor initialContent={await getAboutContent()} />;
};

export { AboutPage, CmsAboutPage };
