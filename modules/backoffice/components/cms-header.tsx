import { requireCmsSession } from "@/modules/auth";
import { getDatabase } from "@/shared/lib/prisma";
import { CmsSidebar } from "./cms-sidebar";

const CmsHeader = async () => {
  const session = await requireCmsSession();
  const database = getDatabase();
  const [products, blog, media] = await Promise.all([database.product.count(), database.blog.count(), database.media.count()]);
  return <CmsSidebar isAdmin={session.user.role === "ADMIN"} counts={{ products, blog, media }} />;
};

export { CmsHeader };
