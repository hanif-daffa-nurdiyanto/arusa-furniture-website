import "server-only";
import { getAuth } from "@/shared/server/auth";
import { getDatabase } from "@/shared/server/database";

const getAdmin = async (requestHeaders: Headers) => {
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const user = await getDatabase().user.findUnique({ where: { id: session.user.id }, select: { role: true, isActive: true } });
  if (!user?.isActive || user.role !== "ADMIN") return null;
  return { id: session.user.id, email: session.user.email, name: session.user.name };
};

export { getAdmin };
