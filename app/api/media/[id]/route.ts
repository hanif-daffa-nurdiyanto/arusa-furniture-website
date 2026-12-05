import { cmsResponse } from "@/modules/cms/server/access";
import { serveMedia } from "@/modules/media/server/media-service";

const GET = (request: Request, context: { params: Promise<{ id: string }> }) => cmsResponse(async () => serveMedia(request, (await context.params).id));

export { GET };
