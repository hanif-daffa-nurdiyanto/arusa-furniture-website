import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { getDatabase } from "@/shared/lib/prisma";

const getCmsSession = cache(async () => {
  const requestHeaders = await headers();

  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session) return null;

  const user = await getDatabase().user.findUnique({
    where: { id: session.user.id },
    select: { role: true, isActive: true },
  });

  if (!user?.isActive) return null;

  return {
    ...session,
    user: { ...session.user, ...user },
  };
});

const getAdminSession = cache(async () => {
  const session = await getCmsSession();
  return session?.user.role === "ADMIN" ? session : null;
});

const requireAdminSession = async () => {
  const session = await getCmsSession();

  if (!session) redirect("/cms/login");
  if (session.user.role !== "ADMIN") redirect("/cms");

  return session;
};

const requireCmsSession = async () => {
  const session = await getCmsSession();

  if (!session) redirect("/cms/login");

  return session;
};

export {
  getCmsSession,
  requireCmsSession,
  getAdminSession,
  requireAdminSession,
};