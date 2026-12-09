import "server-only";
import { getAuth } from "@/shared/server/auth";
import { getDatabase } from "@/shared/server/database";
import { getServerConfig } from "@/shared/server/env";
import { ZodError } from "zod";

import { CmsError } from "@/shared/server/cms-error";

const requireCmsAdmin = async (headers: Headers, mutation = false) => {
  const session = await getAuth().api.getSession({ headers });
  const user = session && await getDatabase().user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, isActive: true, role: true } });
  if (!user?.isActive) throw new CmsError(401, "CMS access required.");
  const admin = user;
  if (mutation && headers.get("origin") !== new URL(getServerConfig().BETTER_AUTH_URL).origin) throw new CmsError(403, "Request origin is not allowed.");
  return admin;
};
const cmsResponse = async (operation: () => Promise<unknown>) => {
  try { const result = await operation(); if (result instanceof Response) { result.headers.set("Cache-Control", "no-store"); return result; } return Response.json(result, { headers: { "Cache-Control": "no-store" } }); }
  catch (error) {
    if (error instanceof CmsError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    if (error instanceof ZodError) return Response.json({ error: "Please correct the highlighted content.", issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })) }, { status: 422, headers: { "Cache-Control": "no-store" } });
    const code = (error as { code?: string }).code;
    const conflict = ["P2002", "P2003", "P2034"].includes(code ?? "");
    return Response.json({ error: conflict ? "Content changed or is still in use. Reload and try again." : "Content operation is temporarily unavailable." }, { status: conflict ? 409 : 503, headers: { "Cache-Control": "no-store" } });
  }
};
const readCmsJson = async (request: Request) => {
  const limit = 512 * 1024;
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new CmsError(415, "JSON content required.");
  const reader = request.body?.getReader();
  if (!reader) throw new CmsError(400, "Content is required.");
  const chunks: Uint8Array[] = []; let size = 0;
  try { while (true) { const item = await reader.read(); if (item.done) break; size += item.value.byteLength; if (size > limit) { await reader.cancel(); throw new CmsError(413, "Content is too large."); } chunks.push(item.value); } }
  finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown; } catch { throw new CmsError(400, "Content could not be read."); }
};

export { CmsError, requireCmsAdmin, cmsResponse, readCmsJson };
