import "server-only";

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { Prisma } from "@/shared/generated/prisma/client";
import { getDatabase } from "@/shared/lib/prisma";
import { RequestError } from "@/shared/lib/request-error";
import { adminJson, readAdminJson, withCmsAdminRequest } from "@/shared/lib/cms-admin-request";
import { parseNewUser } from "../lib/user-validation";

const userSelect = { id: true, name: true, email: true, role: true, isActive: true, createdAt: true } as const;
const handleUsersGet = (request: Request) => withCmsAdminRequest(request, async (session) => {
  const page = Number(new URL(request.url).searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100_000) throw new RequestError("Halaman tidak valid.");
  const [items, total] = await getDatabase().$transaction([
    getDatabase().user.findMany({ select: userSelect, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: 10, skip: (page - 1) * 10 }),
    getDatabase().user.count(),
  ]);
  const owner = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return adminJson({ items: items.map((item) => ({ ...item, createdAt: item.createdAt.toISOString(), protected: item.id === session.user.id || item.email.toLowerCase() === owner })), total, page, pageSize: 10 });
});
const handleUserCreate = (request: Request) => withCmsAdminRequest(request, async () => {
  const input = parseNewUser(await readAdminJson(request));
  const password = await hashPassword(input.password);
  try {
    const saved = await getDatabase().$transaction(async (transaction) => {
      const user = await transaction.user.create({ data: { id: randomUUID(), name: input.name, email: input.email, role: input.role, isActive: true }, select: userSelect });
      await transaction.account.create({ data: { id: randomUUID(), userId: user.id, accountId: user.id, providerId: "credential", password } });
      return user;
    });
    return adminJson({ ...saved, createdAt: saved.createdAt.toISOString(), protected: false }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new RequestError("Email sudah digunakan.", 409, { email: "Gunakan email lain." });
    throw error;
  }
});
const handleUserUpdate = (request: Request, context: { params: Promise<{ id: string }> }) => withCmsAdminRequest(request, async (session) => {
  const { id } = await context.params;
  const input = await readAdminJson(request);
  if (typeof input.isActive !== "boolean" || (input.role !== "ADMIN" && input.role !== "EDITOR")) throw new RequestError("Peran atau status tidak valid.", 422);
  await getDatabase().$transaction(async (transaction) => {
    // Serialize administrator changes and recheck the acting user's privileges after the lock.
    await transaction.$queryRaw(Prisma.sql`SELECT id FROM "User" WHERE role = 'ADMIN' AND "isActive" = true ORDER BY id FOR UPDATE`);
    const actor = await transaction.user.findUnique({ where: { id: session.user.id } });
    if (!actor?.isActive || actor.role !== "ADMIN") throw new RequestError("Akses Admin diperlukan.", 403);
    const target = await transaction.user.findUnique({ where: { id } });
    if (!target) throw new RequestError("Pengguna tidak ditemukan.", 404);
    if (id === session.user.id || target.email.toLowerCase() === process.env.ADMIN_EMAIL?.trim().toLowerCase()) throw new RequestError("Akun sendiri dan admin utama dilindungi dari perubahan akses.", 409);
    await transaction.user.update({ where: { id }, data: { role: input.role as "ADMIN" | "EDITOR", isActive: input.isActive as boolean } });
    await transaction.session.deleteMany({ where: { userId: id } });
  });
  return adminJson({ success: true });
});

export { handleUsersGet, handleUserCreate, handleUserUpdate };
