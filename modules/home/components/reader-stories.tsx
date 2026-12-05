import { MotionCard } from "./landing-motion";
import { ArusaHeading } from "@/shared/ui";
import type { StoryDto } from "@/modules/content";
import type { SectionProps } from "../types";
import { StoryCard } from "./story-card";

const ReaderStories = ({ section, featured, stories }: SectionProps<"stories"> & { featured: StoryDto; stories: StoryDto[] }) => (
  <section id={section.id} aria-labelledby="stories:title" className="space-y-12 px-4 py-24 md:px-3.75">
    <ArusaHeading id="stories:title" className="text-center">{section.data.title}</ArusaHeading>
    <StoryCard story={featured} featured />
    <div className="grid gap-12 md:grid-cols-3 md:gap-6">
      {stories.map((story, index) => <MotionCard key={`${story.id}-${index}`}><StoryCard story={story} /></MotionCard>)}
    </div>
  </section>
);

export { ReaderStories };
