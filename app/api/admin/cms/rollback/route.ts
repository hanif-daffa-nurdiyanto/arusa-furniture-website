import { cmsResponse, readCmsJson, requireCmsAdmin } from "@/modules/cms/server/access";
import { rollbackContent } from "@/modules/cms/server/publishing";

const POST = (request: Request) => cmsResponse(async () => {
  await requireCmsAdmin(request.headers, true);
  return rollbackContent(request.headers, await readCmsJson(request));
});

export { POST };
