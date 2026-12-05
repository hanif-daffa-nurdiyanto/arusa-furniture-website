import { cmsResponse } from "@/modules/cms/server/access";
import { listWorkspace } from "@/modules/cms/server/documents";

const GET = (request: Request) => cmsResponse(() => listWorkspace(request.headers));

export { GET };
