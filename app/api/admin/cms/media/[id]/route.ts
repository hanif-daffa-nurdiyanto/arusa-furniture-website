import { cmsResponse } from "@/modules/cms/server/access";
import { archiveMedia } from "@/modules/media/server/media-service";

const DELETE = (request: Request, context: { params: Promise<{ id: string }> }) => cmsResponse(async () => archiveMedia(request.headers, (await context.params).id));

export { DELETE };
