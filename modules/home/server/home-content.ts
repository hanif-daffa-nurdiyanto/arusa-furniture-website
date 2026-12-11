import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { readPublishedContent } from "@/modules/content/server/published-content";
import { starterContent } from "../data/starter-content";
import { PublicContentError } from "@/modules/content/server/public-content-error";
import { applyRecentCollections } from "./recent-collections";

const getHomeContent = cache(async () => {
  await connection();
  try {
    const published = await readPublishedContent().catch((error) => {
      if (error instanceof PublicContentError && error.code === "CONTENT_NOT_PUBLISHED") return null;
      throw error;
    });
    if (published) return { status: "ready" as const, content: await applyRecentCollections(published) };
    return { status: "starter" as const, content: await applyRecentCollections(starterContent) };
  } catch { return { status: "unavailable" as const }; }
});

export { getHomeContent };
