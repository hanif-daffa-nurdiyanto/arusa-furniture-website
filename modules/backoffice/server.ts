import "server-only";

import { unstable_rethrow } from "next/navigation";
import { getCmsSession } from "@/modules/auth";
import { getDatabase } from "@/shared/lib/prisma";

const handleCmsSummary = async () => {
  try {
    if (!await getCmsSession()) return Response.json({ error: "Session berakhir." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const database = getDatabase();
    const [products, blog, media] = await Promise.all([database.product.count(), database.blog.count(), database.media.count()]);
    return Response.json({ products, blog, media }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    unstable_rethrow(error);
    return Response.json({ error: "Ringkasan belum dapat dimuat." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
};

export { handleCmsSummary };
