import { z } from "zod";
import { actionSchema, cropSchema, headingSchema, priceSchema, sitePayloadSchema, productPayloadSchema, storyPayloadSchema, lookbookPayloadSchema } from "./contracts";

// Public shapes explicitly select fields. They never spread a stored snapshot into a response.
const id = z.uuid();
const slug = z.string().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string().max(2000);
const title = z.string().min(1).max(160);
const imageDtoSchema = z.object({ src: z.string().regex(/^\/api\/media\/[0-9a-f-]{36}$/i), width: z.number().positive(), height: z.number().positive(), alt: z.string().max(500), decorative: z.boolean(), crop: cropSchema.optional() }).refine((image) => image.decorative ? image.alt === "" : image.alt.trim().length > 0);
const responsiveImageDtoSchema = z.object({ desktop: imageDtoSchema, mobile: imageDtoSchema });
const videoDtoSchema = z.object({ src: z.string().regex(/^\/api\/media\/[0-9a-f-]{36}$/i), width: z.number().positive(), height: z.number().positive(), durationMs: z.number().int().positive().max(60000), poster: responsiveImageDtoSchema.optional() }).transform(({ durationMs, ...video }) => ({ ...video, durationSeconds: durationMs / 1000 }));
const productDtoSchema = productPayloadSchema.omit({ schemaVersion: true, image: true }).extend({ id, slug, price: priceSchema, image: imageDtoSchema }).strip();
const storyDtoSchema = storyPayloadSchema.omit({ schemaVersion: true, image: true }).extend({ id, slug, image: responsiveImageDtoSchema }).strip();
const lookbookDtoSchema = lookbookPayloadSchema.omit({ schemaVersion: true, image: true, productRefs: true }).extend({ id, slug, image: responsiveImageDtoSchema, productIds: z.array(id).max(100) }).strip();
const siteDtoSchema = sitePayloadSchema.omit({ schemaVersion: true, logos: true }).extend({ logos: z.object({ header: responsiveImageDtoSchema, footer: responsiveImageDtoSchema }) }).strip();
const baseSection = { id: slug, enabled: z.literal(true) };
const homeSectionDtoSchema = z.discriminatedUnion("type", [
  z.object({ ...baseSection, type: z.literal("hero"), data: z.object({ heading: headingSchema, video: videoDtoSchema, cta: actionSchema }) }),
  z.object({ ...baseSection, type: z.literal("intro"), data: z.object({ heading: headingSchema, description: text, cta: actionSchema, images: z.object({ "top-center": responsiveImageDtoSchema, "left-top": responsiveImageDtoSchema, "left-bottom": responsiveImageDtoSchema, "right-top": responsiveImageDtoSchema, "right-middle": responsiveImageDtoSchema, "bottom-right": responsiveImageDtoSchema }) }) }),
  z.object({ ...baseSection, type: z.literal("featured-products"), data: z.object({ title, productIds: z.array(id).min(1).max(100), cta: actionSchema }) }),
  z.object({ ...baseSection, type: z.literal("product-highlight"), data: z.object({ title, description: text, image: responsiveImageDtoSchema, productId: id }) }),
  z.object({ ...baseSection, type: z.literal("lifestyle"), data: z.object({ image: responsiveImageDtoSchema, productIds: z.array(id).length(2) }) }),
  z.object({ ...baseSection, type: z.literal("lookbook"), data: z.object({ lookbookId: id, cta: actionSchema }) }),
  z.object({ ...baseSection, type: z.literal("details"), data: z.object({ heading: headingSchema, eyebrow: text, description: text, images: z.object({ main: responsiveImageDtoSchema, secondaryTop: responsiveImageDtoSchema, secondaryBottom: responsiveImageDtoSchema, panorama: responsiveImageDtoSchema, inset: imageDtoSchema.optional() }) }) }),
  z.object({ ...baseSection, type: z.literal("stories"), data: z.object({ title, featuredStoryId: id, storyIds: z.array(id).max(100) }) }),
  z.object({ ...baseSection, type: z.literal("newsletter"), data: z.object({ heading: headingSchema, description: text, background: responsiveImageDtoSchema, label: title, placeholder: title, buttonLabel: title, mode: z.literal("demo") }) }),
]);
const publicSnapshotSchema = z.object({ schemaVersion: z.literal(1), site: siteDtoSchema, home: z.object({ sections: z.array(homeSectionDtoSchema).min(1).max(9) }), products: z.array(productDtoSchema).max(300), lookbooks: z.array(lookbookDtoSchema).max(300), stories: z.array(storyDtoSchema).max(300) }).superRefine((snapshot, ctx) => {
  const unique = (items: Array<{ id: string; slug: string }>) => new Set(items.map((item) => item.id)).size === items.length && new Set(items.map((item) => item.slug)).size === items.length;
  if (![snapshot.products, snapshot.lookbooks, snapshot.stories].every(unique)) ctx.addIssue({ code: "custom", message: "Duplicate public identities." });
  const sections = snapshot.home.sections;
  if (sections[0]?.type !== "hero" || new Set(sections.map((section) => section.id)).size !== sections.length || new Set(sections.map((section) => section.type)).size !== sections.length) ctx.addIssue({ code: "custom", message: "Invalid public sections." });
  const products = new Set(snapshot.products.map((item) => item.id));
  const stories = new Set(snapshot.stories.map((item) => item.id));
  const books = new Set(snapshot.lookbooks.map((item) => item.id));
  const invalidReference = sections.some((section) => {
    const data = section.data;
    return ("productIds" in data && data.productIds.some((item) => !products.has(item))) || ("productId" in data && !products.has(data.productId)) || ("lookbookId" in data && !books.has(data.lookbookId)) || ("featuredStoryId" in data && (!stories.has(data.featuredStoryId) || data.storyIds.some((item) => !stories.has(item))));
  });
  if (invalidReference || snapshot.lookbooks.some((book) => book.productIds.some((item) => !products.has(item)))) ctx.addIssue({ code: "custom", message: "Incomplete public snapshot." });
});

type PublicSnapshot = z.infer<typeof publicSnapshotSchema>;
type ReleaseDto = { id: string; version: number; publishedAt: string };
type SiteContentDto = PublicSnapshot & { release: ReleaseDto };
type ProductDto = z.infer<typeof productDtoSchema>;
type StoryDto = z.infer<typeof storyDtoSchema>;
type LookbookDto = z.infer<typeof lookbookDtoSchema>;
type HomeSectionDto = z.infer<typeof homeSectionDtoSchema>;

export { publicSnapshotSchema };
export type { SiteContentDto, PublicSnapshot, ReleaseDto, ProductDto, StoryDto, LookbookDto, HomeSectionDto };
