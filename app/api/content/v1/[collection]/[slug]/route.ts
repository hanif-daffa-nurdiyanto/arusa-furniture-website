import { readPublicItem } from "@/modules/content/server/public-queries";
import { publicContentResponse } from "@/modules/content/server/public-content-error";

const GET = (_request: Request, { params }: { params: Promise<{ collection: string; slug: string }> }) => publicContentResponse(async () => {
  const { collection, slug } = await params;
  return readPublicItem(collection, slug);
});
export { GET };
