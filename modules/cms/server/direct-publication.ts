import "server-only";

import type { Prisma } from "@/shared/generated/prisma/client";
import { compileContent } from "@/modules/content/server/compile";
import { revisionInput } from "./documents";

// Publishing an editor updates the live landing snapshot in the same transaction.
// Historical releases are retained only as migration input; there is no release workflow.
const updateLandingPublication = async (tx: Prisma.TransactionClient) => {
  const roots = await tx.contentDocument.findMany({ where: { kind: { in: ["SITE", "HOME"] }, archivedAt: null } });
  const siteId = roots.find((item) => item.kind === "SITE")?.publishedRevisionId;
  const homeId = roots.find((item) => item.kind === "HOME")?.publishedRevisionId;
  if (!siteId || !homeId) return;
  const compiled = await compileContent(tx, siteId, homeId, false, true);
  await tx.site.update({ where: { id: "arusa" }, data: {
    publicSnapshot: revisionInput(compiled.snapshot), publicMediaIds: compiled.publicMediaIds,
    publishedAt: new Date(), version: { increment: 1 },
  } });
};

export { updateLandingPublication };
