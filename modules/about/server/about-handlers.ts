import "server-only";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { AboutError, parseAboutContent } from "../lib/about-validation";
import { assertAboutAdmin, getAboutContent, saveAboutContent } from "./about-service";

const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
const withAboutRequest = async (request: Request, action: () => Promise<Response>) => {
  try {
    await assertAboutAdmin();
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      if (request.headers.get("x-cms-request") !== "1" || (origin && origin !== new URL(process.env.BETTER_AUTH_URL!).origin)) throw new AboutError("Permintaan tidak diizinkan.", 403);
    }
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof AboutError) return json({ error: error.message, fields: error.fields }, error.status);
    return json({ error: "Halaman tentang gagal diproses. Silakan coba kembali." }, 500);
  }
};
const readAboutJson = async (request: Request): Promise<unknown> => {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new AboutError("Gunakan data JSON.");
  const reader = request.body?.getReader();
  if (!reader) throw new AboutError("Data konten tidak valid.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 512 * 1024) { await reader.cancel(); throw new AboutError("Konten terlalu besar.", 413); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new AboutError("Data konten tidak valid."); }
};
const handleAboutGet = (request: Request) => withAboutRequest(request, async () => json(await getAboutContent()));
const handleAboutUpdate = (request: Request) => withAboutRequest(request, async () => {
  const saved = await saveAboutContent(parseAboutContent(await readAboutJson(request)));
  revalidatePath("/about"); revalidatePath("/cms/about");
  return json(saved);
});

export { handleAboutGet, handleAboutUpdate };
