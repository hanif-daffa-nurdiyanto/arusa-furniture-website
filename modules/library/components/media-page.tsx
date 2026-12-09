import { requireCmsSession } from "@/modules/auth";
import { MediaLibrary } from "./media-library";

const MediaPage = async () => {
  await requireCmsSession();
  return <MediaLibrary />;
};

export { MediaPage };
