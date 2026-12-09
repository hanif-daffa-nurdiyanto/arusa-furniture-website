import { z } from "zod";

const contentKindSchema = z.enum(["SITE", "HOME", "PRODUCT", "LOOKBOOK", "STORY"]);
const slugSchema = z.string().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const textSchema = z.string().trim().min(1).max(2000);
const titleSchema = z.string().trim().min(1).max(160);
const referenceSchema = z.strictObject({ documentId: z.uuid(), revisionId: z.uuid() });
const referencesSchema = z.array(referenceSchema).max(100).refine((items) => new Set(items.map((item) => item.documentId)).size === items.length, "Document references must be unique.");
const headingSchema = z.array(z.strictObject({ text: z.string().min(1).max(160), italic: z.boolean() })).min(1).max(24).refine((parts) => parts.map((part) => part.text).join("").trim().length > 0 && parts.map((part) => part.text).join("").length <= 160, "Heading must contain 1–160 characters.");
const cropSchema = z.strictObject({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), width: z.number().positive().max(1), height: z.number().positive().max(1) }).refine((crop) => crop.x + crop.width <= 1 && crop.y + crop.height <= 1, "Crop must remain within the source image.");
const imageUsageSchema = z.strictObject({ mediaId: z.uuid(), alt: z.string().max(500), decorative: z.boolean(), crop: cropSchema.optional() }).refine((image) => image.decorative ? image.alt === "" : image.alt.trim().length > 0, "Informative images need alt text; decorative images need empty alt text.");
const responsiveImageSchema = z.strictObject({ desktop: imageUsageSchema, mobile: imageUsageSchema });
const actionSchema = z.strictObject({
  label: titleSchema,
  target: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("section"), sectionId: slugSchema }),
    z.strictObject({ kind: z.literal("external"), url: z.url().refine((value) => { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; }, "External links must use HTTPS without credentials.") }),
    z.strictObject({ kind: z.literal("brand-story") }),
  ]),
});
const priceSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("display"), label: z.string().trim().min(1).max(80) }),
  z.strictObject({ kind: z.literal("money"), amountMinor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), currency: z.string().regex(/^[A-Z]{3}$/).refine((code) => Intl.supportedValuesOf("currency").includes(code), "Unsupported currency.") }),
]);
const sitePayloadSchema = z.strictObject({
  schemaVersion: z.literal(1), name: titleSchema, locale: z.literal("en"),
  seo: z.strictObject({ title: titleSchema, description: textSchema }),
  logos: z.strictObject({ header: responsiveImageSchema, footer: responsiveImageSchema }),
  navigation: z.array(actionSchema).max(30),
  footerGroups: z.array(z.strictObject({ title: titleSchema, links: z.array(actionSchema).max(30) })).max(8),
});
const productPayloadSchema = z.strictObject({ schemaVersion: z.literal(1), name: titleSchema, description: z.string().max(2000), price: priceSchema, image: imageUsageSchema });
const storyPayloadSchema = z.strictObject({ schemaVersion: z.literal(1), title: titleSchema, excerpt: textSchema, body: z.array(textSchema).max(100), image: responsiveImageSchema });
const lookbookPayloadSchema = z.strictObject({ schemaVersion: z.literal(1), title: titleSchema, description: textSchema, image: responsiveImageSchema, metadata: z.array(z.strictObject({ label: titleSchema, value: textSchema })).max(20), productRefs: referencesSchema });
const sectionBase = { id: slugSchema, enabled: z.boolean() };
const homeSectionSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...sectionBase, type: z.literal("hero"), data: z.strictObject({ heading: headingSchema, video: z.strictObject({ mediaId: z.uuid(), poster: responsiveImageSchema.optional() }), cta: actionSchema }) }),
  z.strictObject({ ...sectionBase, type: z.literal("intro"), data: z.strictObject({ heading: headingSchema, description: textSchema, cta: actionSchema, images: z.strictObject({ "top-center": responsiveImageSchema, "left-top": responsiveImageSchema, "left-bottom": responsiveImageSchema, "right-top": responsiveImageSchema, "right-middle": responsiveImageSchema, "bottom-right": responsiveImageSchema }) }) }),
  z.strictObject({ ...sectionBase, type: z.literal("featured-products"), data: z.strictObject({ title: titleSchema, productRefs: referencesSchema.min(1), cta: actionSchema }) }),
  z.strictObject({ ...sectionBase, type: z.literal("product-highlight"), data: z.strictObject({ title: titleSchema, description: textSchema, image: responsiveImageSchema, productRef: referenceSchema }) }),
  z.strictObject({ ...sectionBase, type: z.literal("lifestyle"), data: z.strictObject({ image: responsiveImageSchema, productRefs: referencesSchema.length(2) }) }),
  z.strictObject({ ...sectionBase, type: z.literal("lookbook"), data: z.strictObject({ lookbookRef: referenceSchema, cta: actionSchema }) }),
  z.strictObject({ ...sectionBase, type: z.literal("details"), data: z.strictObject({ heading: headingSchema, eyebrow: textSchema, description: textSchema, images: z.strictObject({ main: responsiveImageSchema, secondaryTop: responsiveImageSchema, secondaryBottom: responsiveImageSchema, panorama: responsiveImageSchema, inset: imageUsageSchema.optional() }) }) }),
  z.strictObject({ ...sectionBase, type: z.literal("stories"), data: z.strictObject({ title: titleSchema, featuredStoryRef: referenceSchema, storyRefs: referencesSchema }) }),
  z.strictObject({ ...sectionBase, type: z.literal("newsletter"), data: z.strictObject({ heading: headingSchema, description: textSchema, background: responsiveImageSchema, label: titleSchema, placeholder: titleSchema, buttonLabel: titleSchema, mode: z.literal("demo") }) }),
]);
const homePayloadSchema = z.strictObject({ schemaVersion: z.literal(1), sections: z.array(homeSectionSchema).min(1).max(9) }).superRefine((home, ctx) => {
  const enabled = home.sections.filter((section) => section.enabled);
  if (enabled[0]?.type !== "hero") ctx.addIssue({ code: "custom", message: "The first enabled section must be hero.", path: ["sections"] });
  if (new Set(home.sections.map((section) => section.id)).size !== home.sections.length || new Set(home.sections.map((section) => section.type)).size !== home.sections.length) ctx.addIssue({ code: "custom", message: "Section IDs and types must be unique.", path: ["sections"] });
  const anchors = new Set(enabled.map((section) => section.id));
  for (const [index, section] of home.sections.entries()) {
    if (!section.enabled || !("cta" in section.data)) continue;
    const target = section.data.cta.target;
    if (target.kind === "section" && !anchors.has(target.sectionId)) ctx.addIssue({ code: "custom", message: "CTA target must be an enabled section.", path: ["sections", index, "data", "cta"] });
    if (target.kind === "brand-story" && !enabled.some((item) => item.type === "intro")) ctx.addIssue({ code: "custom", message: "Brand story action requires an enabled intro.", path: ["sections", index, "data", "cta"] });
  }
});
const payloadSchemas = { SITE: sitePayloadSchema, HOME: homePayloadSchema, PRODUCT: productPayloadSchema, LOOKBOOK: lookbookPayloadSchema, STORY: storyPayloadSchema };
const parseContentPayload = (kind: z.infer<typeof contentKindSchema>, input: unknown) => payloadSchemas[kind].parse(input);
const createDocumentSchema = z.strictObject({ kind: contentKindSchema, slug: slugSchema }).superRefine((document, ctx) => {
  if ((document.kind === "SITE" && document.slug !== "site") || (document.kind === "HOME" && document.slug !== "home")) ctx.addIssue({ code: "custom", message: "Singleton slugs must be site/home respectively.", path: ["slug"] });
});

type ContentKind = z.infer<typeof contentKindSchema>;
type HomePayload = z.infer<typeof homePayloadSchema>;
type ContentPayload = ReturnType<typeof parseContentPayload>;

export { sitePayloadSchema, productPayloadSchema, storyPayloadSchema, lookbookPayloadSchema, headingSchema, contentKindSchema, createDocumentSchema, parseContentPayload, cropSchema, imageUsageSchema, actionSchema, priceSchema, homePayloadSchema };
export type { ContentKind, HomePayload, ContentPayload };
