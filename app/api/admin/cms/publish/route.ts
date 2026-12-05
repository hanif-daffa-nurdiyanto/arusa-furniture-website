import { cmsResponse, readCmsJson, requireCmsAdmin } from "@/modules/cms/server/access";
import { publishContent } from "@/modules/cms/server/publishing";

const POST = (request: Request) => cmsResponse(async () => {
  await requireCmsAdmin(request.headers, true);
  return publishContent(request.headers, await readCmsJson(request));
});

export { POST };
