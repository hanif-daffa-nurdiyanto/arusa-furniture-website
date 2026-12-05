import { cmsResponse, readCmsJson, requireCmsAdmin } from "@/modules/cms/server/access";
import { saveDocument, archiveDocument } from "@/modules/cms/server/documents";

type Context = { params: Promise<{ id: string }> };
const PUT = (request: Request, context: Context) => cmsResponse(async () => {
  await requireCmsAdmin(request.headers, true);
  return saveDocument(request.headers, (await context.params).id, await readCmsJson(request));
});
const DELETE = (request: Request, context: Context) => cmsResponse(async () => {
  await requireCmsAdmin(request.headers, true);
  return archiveDocument(request.headers, (await context.params).id, await readCmsJson(request));
});

export { PUT, DELETE };
