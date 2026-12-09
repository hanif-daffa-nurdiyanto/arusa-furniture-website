import { UserRound } from "lucide-react";
import { SiteText } from "@/shared/site/site-text";
import { SiteNav } from "@/shared/site/localized-elements";
import type { RichHeading } from "@/shared/rich-text/outline";

const BlogSidebar = ({ author, headings }: { author: { name: string } | null; headings: RichHeading[] }) => (
  <aside className="space-y-6 border-t border-border py-6 lg:sticky lg:top-8 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
    <section className="space-y-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-muted"><SiteText text="Penulis" /></h2>
      <div className="flex items-center gap-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><UserRound size={24} aria-hidden="true" /></span><p className="min-w-0 break-words font-semibold">{author?.name || <SiteText text="Penulis" />}</p></div>
    </section>
    {headings.length > 0 && <section className="border-t border-border pt-6">
      <h2 className="mb-4 font-semibold"><SiteText text="Daftar isi" /></h2>
      <SiteNav aria-label="Daftar isi artikel"><ol className="space-y-3">{headings.map((heading, index) => <li key={heading.id}><a href={`#${heading.id}`} className="flex gap-3 rounded text-sm leading-6 text-muted transition-colors hover:text-primary"><span className="shrink-0 tabular-nums text-primary">{index + 1}.</span><span className="min-w-0 break-words">{heading.title}</span></a></li>)}</ol></SiteNav>
    </section>}
  </aside>
);
export { BlogSidebar };
