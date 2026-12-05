import "server-only";
import { z } from "zod";
import type { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/server/database";
import { compileContent } from "@/modules/content/server/compile";
import { CmsError, requireCmsAdmin } from "./access";
import { revisionInput } from "./documents";

const selectionSchema = z.strictObject({ siteRevisionId: z.uuid(), homeRevisionId: z.uuid(), expectedSiteVersion: z.number().int().nonnegative() });
const publishWithinTransaction = async (tx: Prisma.TransactionClient, actorId: string, input: unknown) => {
  const selection = selectionSchema.parse(input);
  await tx.$queryRaw`SELECT id FROM "Site" WHERE id='arusa' FOR UPDATE`;
  const site = await tx.site.findUniqueOrThrow({ where: { id: "arusa" } });
  if (site.version !== selection.expectedSiteVersion) throw new CmsError(409, "The published version changed. Reload and preview again.");
  const compiled = await compileContent(tx, selection.siteRevisionId, selection.homeRevisionId, true);
  const release = await tx.contentRelease.create({ data: { version: site.version + 1, siteRevisionId: selection.siteRevisionId, homeRevisionId: selection.homeRevisionId, snapshot: revisionInput(compiled.snapshot), publicMediaIds: compiled.publicMediaIds, createdById: actorId } });
  await tx.releaseRevision.createMany({ data: compiled.entries.map((entry) => ({ ...entry, releaseId: release.id })) });
  await tx.contentRelease.update({ where: { id: release.id }, data: { sealedAt: new Date() } });
  const updated = await tx.site.updateMany({ where: { id: "arusa", version: selection.expectedSiteVersion }, data: { publishedReleaseId: release.id, version: { increment: 1 } } });
  if (updated.count !== 1) throw new CmsError(409, "The published version changed.");
  await tx.auditEvent.create({ data: { actorId, action: "SITE_PUBLISHED", releaseId: release.id, summary: `Published site version ${release.version}.` } });
  return { releaseId: release.id, version: release.version };
};
const previewContent = async (headers: Headers, input: unknown) => {
  await requireCmsAdmin(headers, true); const selection = selectionSchema.parse(input);
  return getDatabase().$transaction(async (tx) => {
    const site = await tx.site.findUniqueOrThrow({ where: { id: "arusa" } });
    if (site.version !== selection.expectedSiteVersion) throw new CmsError(409, "The published version changed. Reload before previewing.");
    const result = await compileContent(tx, selection.siteRevisionId, selection.homeRevisionId, false);
    return { preview: result.snapshot, selection };
  }, { isolationLevel: "RepeatableRead", timeout: 60000 });
};
const publishContent = async (headers: Headers, input: unknown) => {
  const admin = await requireCmsAdmin(headers, true);
  return getDatabase().$transaction((tx) => publishWithinTransaction(tx, admin.id, input), { timeout: 60000 });
};
const rollbackContent = async (headers: Headers, input: unknown) => {
  const admin = await requireCmsAdmin(headers, true);
  const data = z.strictObject({ releaseId: z.uuid(), expectedSiteVersion: z.number().int().nonnegative() }).parse(input);
  return getDatabase().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Site" WHERE id='arusa' FOR UPDATE`;
    const site = await tx.site.findUniqueOrThrow({ where: { id: "arusa" } });
    if (site.version !== data.expectedSiteVersion) throw new CmsError(409, "The published version changed. Reload first.");
    const release = await tx.contentRelease.findUnique({ where: { id: data.releaseId } });
    if (!release?.sealedAt) throw new CmsError(404, "Release is unavailable.");
    await compileContent(tx, release.siteRevisionId, release.homeRevisionId, true);
    await tx.site.update({ where: { id: "arusa" }, data: { publishedReleaseId: release.id, version: { increment: 1 } } });
    await tx.auditEvent.create({ data: { actorId: admin.id, action: "SITE_ROLLED_BACK", releaseId: release.id, summary: `Selected retained release ${release.version}.` } });
    return { releaseId: release.id };
  }, { timeout: 60000 });
};

export { previewContent, publishContent, rollbackContent, publishWithinTransaction };
