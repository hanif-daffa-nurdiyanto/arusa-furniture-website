import { cmsResponse } from "@/modules/cms/server/access";
import { uploadMedia } from "@/modules/media/server/media-service";

const POST = (request: Request) => cmsResponse(() => uploadMedia(request));

export { POST };
