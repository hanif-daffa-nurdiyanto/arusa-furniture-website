import "server-only";
import { unstable_rethrow } from "next/navigation";
import { getSiteSettings } from "@/modules/settings/server/site-settings";
import { getDatabase } from "@/shared/lib/prisma";

const handleCartProducts = async (request: Request) => {
  const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
  try {
    const settings = await getSiteSettings();
    if (!settings.marketplaceEnabled) return json({ enabled: false, currency: settings.currency, items: [] });
    const raw = new URL(request.url).searchParams.get("slugs") || "";
    const slugs = [...new Set(raw ? raw.split(",") : [])];
    if (raw.length > 8050 || slugs.length > 50 || slugs.some((slug) => slug.length > 160 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))) return json({ error: "Keranjang tidak valid." }, 400);
    const products = await getDatabase().product.findMany({ where: { slug: { in: slugs }, status: "PUBLISHED" }, select: { slug: true, name: true, price: true, discount: true, images: { orderBy: { position: "asc" }, where: { media: { status: "READY" } }, take: 1, select: { media: { select: { id: true, alt: true, name: true } } } } } });
    return json({ enabled: true, currency: settings.currency, items: products.map(({ images, ...product }) => ({ ...product, image: images[0]?.media || null })) });
  } catch (error) { unstable_rethrow(error); return json({ error: "Keranjang gagal dimuat. Coba kembali." }, 500); }
};
export { handleCartProducts };
