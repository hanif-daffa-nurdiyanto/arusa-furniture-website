import type { HomeSectionDto, SiteContentDto } from "@/modules/content";
type SectionOf<K extends HomeSectionDto["type"]> = Extract<HomeSectionDto, { type: K }>;
type SectionProps<K extends HomeSectionDto["type"]> = { section: SectionOf<K> };
type BrandContent = { title: string; description: string };
type HomeContent = Omit<SiteContentDto, "release">;
export type { SectionOf, SectionProps, BrandContent, HomeContent };
