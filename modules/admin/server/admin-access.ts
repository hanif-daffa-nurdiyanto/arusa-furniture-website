import "server-only";
import { getAuth } from "@/shared/server/auth";
import { getDatabase } from "@/shared/server/database";

const getAdmin = async (requestHeaders: Headers) => {
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const membership = await getDatabase().adminMembership.findUnique({ where: { userId: session.user.id } });
  if (!membership?.active || membership.role !== "ADMIN") return null;
  return { id: session.user.id, email: session.user.email, name: session.user.name };
};

export { getAdmin };
