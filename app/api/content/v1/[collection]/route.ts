import { readPublicCollection } from "@/modules/content/server/public-queries";
import { publicContentResponse } from "@/modules/content/server/public-content-error";

const GET = (request: Request, { params }: { params: Promise<{ collection: string }> }) => publicContentResponse(async () => {
  const { collection } = await params;
  return readPublicCollection(collection, new URL(request.url).searchParams);
});
export { GET };
