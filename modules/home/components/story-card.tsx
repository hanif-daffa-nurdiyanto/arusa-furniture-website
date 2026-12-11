"use client";

import { ContentImage } from "@/shared/ui/content-image";
import Link from "next/link";
import { arusaActionStyles } from "@/shared/ui/arusa-action-styles";
import { ArusaHeading, ArusaParagraph } from "@/shared/ui";
import type { StoryDto } from "@/modules/content";

type StoryCardProps = { story: StoryDto; featured?: boolean };

const StoryCard = ({ story, featured = false }: StoryCardProps) => (
    <article className={featured ? "grid items-center gap-9 md:grid-cols-2 md:gap-12" : "space-y-6"}>
      <div className={`relative overflow-hidden ${featured ? "aspect-343/289 md:col-start-2 md:row-start-1 md:aspect-664/561" : "aspect-343/289 md:aspect-454/383"}`}>
        <Link href={`/blog/${story.slug}`} aria-label={story.title} className="absolute inset-0 z-10" />
        <ContentImage image={story.image} sizes={featured ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 33vw, 100vw"} />
      </div>
      <div className={`space-y-6 ${featured ? "mx-auto max-w-126.5 md:col-start-1 md:row-start-1" : ""}`}>
        <ArusaHeading as="h3" size="small"><Link href={`/blog/${story.slug}`}>{story.title}</Link></ArusaHeading>
        <ArusaParagraph>{story.excerpt}</ArusaParagraph>
        <Link href={`/blog/${story.slug}`} className={arusaActionStyles("text")}>Read story</Link>
      </div>
    </article>
);

export { StoryCard };
