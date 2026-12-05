import { readPublishedContent } from "@/modules/content/server/published-content";
import { publicContentResponse } from "@/modules/content/server/public-content-error";

const GET = () => publicContentResponse(() => readPublishedContent());
export { GET };
