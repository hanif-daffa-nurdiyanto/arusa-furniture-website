import "server-only";
import { z } from "zod";
import type { ReleaseDto } from "../public-contracts";
import { readPublishedContent } from "./published-content";
import { PublicContentError } from "./public-content-error";

const collectionSchema = z.enum(["products", "stories"]);
type PublicCollection = z.infer<typeof collectionSchema>;
const cursorSchema = z.strictObject({ v: z.literal(1), releaseId: z.uuid(), collection: collectionSchema, slug: z.string().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), id: z.uuid() });
type Cursor = z.infer<typeof cursorSchema>;
type PageQuery = { limit: number; cursor?: Cursor };
const invalidQuery = () => new PublicContentError("INVALID_CONTENT_QUERY");
const parsePageQuery = (params: URLSearchParams, collection: PublicCollection): PageQuery => {
  if ([...params.keys()].some((key) => !["limit", "cursor"].includes(key)) || params.getAll("limit").length > 1 || params.getAll("cursor").length > 1) throw invalidQuery();
  const rawLimit = params.get("limit") ?? (collection === "products" ? "24" : "12");
  if (!/^[1-9]\d{0,2}$/.test(rawLimit) || Number(rawLimit) > 100) throw invalidQuery();
  const rawCursor = params.get("cursor");
  if (rawCursor === null) return { limit: Number(rawLimit) };
  if (!/^[A-Za-z0-9_-]{1,1024}$/.test(rawCursor)) throw invalidQuery();
  try {
    const buffer = Buffer.from(rawCursor, "base64url");
    if (buffer.toString("base64url") !== rawCursor) throw invalidQuery();
    const cursor = cursorSchema.parse(JSON.parse(buffer.toString("utf8")));
    if (cursor.collection !== collection) throw invalidQuery();
    return { limit: Number(rawLimit), cursor };
  } catch { throw invalidQuery(); }
};
const paginatePublishedItems = <T extends { id: string; slug: string }>(items: T[], release: ReleaseDto, collection: PublicCollection, query: PageQuery) => {
  if (query.cursor && query.cursor.releaseId !== release.id) throw new PublicContentError("CONTENT_VERSION_CHANGED");
  const sorted = [...items].sort((a, b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const anchor = query.cursor ? sorted.findIndex((item) => item.id === query.cursor!.id && item.slug === query.cursor!.slug) : -1;
  if (query.cursor && anchor === -1) throw invalidQuery();
  const start = anchor + 1;
  const page = sorted.slice(start, start + query.limit);
  const hasNextPage = start + page.length < sorted.length;
  const last = page.at(-1);
  const nextCursor = hasNextPage && last ? Buffer.from(JSON.stringify({ v: 1, releaseId: release.id, collection, slug: last.slug, id: last.id } satisfies Cursor)).toString("base64url") : null;
  return { schemaVersion: 1 as const, release, items: page, pageInfo: { limit: query.limit, hasNextPage, nextCursor } };
};
const readPublicCollection = async (collection: string, params: URLSearchParams) => {
  const parsed = collectionSchema.safeParse(collection);
  if (!parsed.success) throw new PublicContentError("CONTENT_NOT_FOUND");
  const query = parsePageQuery(params, parsed.data);
  const content = await readPublishedContent();
  return parsed.data === "products" ? paginatePublishedItems(content.products, content.release, "products", query) : paginatePublishedItems(content.stories, content.release, "stories", query);
};
const readPublicItem = async (collection: string, slug: string) => {
  if (!["products", "stories", "lookbooks"].includes(collection) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) throw new PublicContentError("CONTENT_NOT_FOUND");
  const content = await readPublishedContent();
  const items = collection === "products" ? content.products : collection === "stories" ? content.stories : content.lookbooks;
  const item = items.find((candidate) => candidate.slug === slug);
  if (!item) throw new PublicContentError("CONTENT_NOT_FOUND");
  return { schemaVersion: 1 as const, release: content.release, item };
};
export { parsePageQuery, paginatePublishedItems, readPublicCollection, readPublicItem };
