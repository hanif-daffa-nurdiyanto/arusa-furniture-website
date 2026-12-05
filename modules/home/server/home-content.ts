import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { readPublishedContent } from "@/modules/content/server/published-content";
import { starterContent } from "../data/starter-content";
import { PublicContentError } from "@/modules/content/server/public-content-error";

// React cache shares one release between page and metadata within this request only.
const getHomeContent = cache(async () => {
  await connection();
  try { return { status: "ready" as const, content: await readPublishedContent() }; }
  catch (error) {
    if (error instanceof PublicContentError && error.code === "CONTENT_NOT_PUBLISHED") return { status: "starter" as const, content: starterContent };
    return { status: "unavailable" as const };
  }
});
export { getHomeContent };
