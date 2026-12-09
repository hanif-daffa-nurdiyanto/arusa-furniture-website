import { SiteText } from "@/shared/site/site-text";
type PagePlaceholderProps = { title: string; description: string };

const PagePlaceholder = ({ title, description }: PagePlaceholderProps) => (
  <section className="public-panel p-8 sm:p-12">
    <p className="text-xs font-medium uppercase tracking-widest text-muted"><SiteText text={"Segera hadir"} /></p>
    <h1 className="mt-4 text-3xl font-medium tracking-tight"><SiteText text={title} /></h1>
    <p className="mt-4 max-w-xl leading-7 text-muted"><SiteText text={description} /></p>
  </section>
);

export { PagePlaceholder };
