import "server-only";

import { unstable_rethrow } from "next/navigation";
import { getCmsSession } from "@/modules/auth";
import { RequestError } from "./request-error";

type CmsSession = NonNullable<Awaited<ReturnType<typeof getCmsSession>>>;
const adminJson = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
const withCmsAdminRequest = async (request: Request, action: (session: CmsSession) => Promise<Response>) => {
  try {
    const session = await getCmsSession();
    if (!session) throw new RequestError("Session berakhir. Silakan login kembali.", 401);
    if (session.user.role !== "ADMIN") throw new RequestError("Hanya Admin yang dapat mengakses fitur ini.", 403);
    const origin = request.headers.get("origin");
    if (request.method !== "GET" && (request.headers.get("x-cms-request") !== "1" || (origin && origin !== new URL(process.env.BETTER_AUTH_URL!).origin))) throw new RequestError("Permintaan tidak diizinkan.", 403);
    return await action(session);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RequestError) return adminJson({ error: error.message, fields: error.fields }, error.status);
    return adminJson({ error: "Permintaan gagal diproses. Silakan coba kembali." }, 500);
  }
};
const readAdminJson = async (request: Request): Promise<Record<string, unknown>> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new RequestError("Gunakan data JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new RequestError("Data tidak valid.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32 * 1024) { await reader.cancel(); throw new RequestError("Data terlalu besar.", 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try {
    const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch { throw new RequestError("Data tidak valid."); }
};

export { adminJson, withCmsAdminRequest, readAdminJson };
