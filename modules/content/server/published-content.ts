import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/server/database";
import { publicSnapshotSchema, type SiteContentDto } from "../public-contracts";
import { PublicContentError } from "./public-content-error";

type ReleaseDatabase = Pick<Prisma.TransactionClient, "site" | "contentRelease">;
// Read the current pointer every time. A selected release is immutable, so a subsequent
// publish/restore cannot mix that release's snapshot with another version's collections.
const readPublishedContent = async (database?: ReleaseDatabase): Promise<SiteContentDto> => {
  try {
    const reader = database ?? getDatabase();
    const site = await reader.site.findUnique({ where: { id: "arusa" }, select: { id: true, version: true, publishedReleaseId: true, publicSnapshot: true, publishedAt: true } });
    if (!site) throw new PublicContentError("CONTENT_UNAVAILABLE");
    if (site.publicSnapshot && site.publishedAt) {
      const parsed = publicSnapshotSchema.safeParse(site.publicSnapshot);
      if (!parsed.success) throw new PublicContentError("CONTENT_UNAVAILABLE");
      return { ...parsed.data, release: { id: `00000000-0000-4000-8000-${String(site.version).padStart(12, "0")}`, version: site.version, publishedAt: site.publishedAt.toISOString() } };
    }
    if (!site.publishedReleaseId) throw new PublicContentError("CONTENT_NOT_PUBLISHED");
    const release = await reader.contentRelease.findUnique({ where: { id: site.publishedReleaseId }, select: { id: true, siteId: true, version: true, schemaVersion: true, snapshot: true, sealedAt: true } });
    if (!release?.sealedAt || release.siteId !== "arusa" || release.schemaVersion !== 1) throw new PublicContentError("CONTENT_UNAVAILABLE");
    const parsed = publicSnapshotSchema.safeParse(release.snapshot);
    if (!parsed.success) throw new PublicContentError("CONTENT_UNAVAILABLE");
    return { ...parsed.data, release: { id: release.id, version: release.version, publishedAt: release.sealedAt.toISOString() } };
  } catch (cause) {
    if (cause instanceof PublicContentError) throw cause;
    throw new PublicContentError("CONTENT_UNAVAILABLE");
  }
};
export { readPublishedContent };
