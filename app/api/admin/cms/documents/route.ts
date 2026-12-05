import { cmsResponse, readCmsJson, requireCmsAdmin } from "@/modules/cms/server/access";
import { createDocument } from "@/modules/cms/server/documents";

const POST = (request: Request) => cmsResponse(async () => {
  await requireCmsAdmin(request.headers, true);
  return createDocument(request.headers, await readCmsJson(request));
});

export { POST };
