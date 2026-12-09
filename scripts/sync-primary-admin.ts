import { loadEnvConfig } from "@next/env";
import { randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { getDatabase } from "../shared/server/database";
import { getPrimaryAdminConfig } from "../shared/server/env";

loadEnvConfig(process.cwd());

const syncPrimaryAdmin = async () => {
  const config = getPrimaryAdminConfig();
  const database = getDatabase();
  try {
    // Serialize concurrent bootstrap/rotation commands without a signup endpoint.
    await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(118329, 1)`;
      const primary = await tx.adminMembership.findUnique({ where: { bootstrapKey: "primary" }, include: { user: { include: { accounts: true } } } });
      const collision = await tx.user.findUnique({ where: { email: config.ADMIN_EMAIL } });
      if (collision && collision.id !== primary?.userId) throw new Error("Configured admin email belongs to another account; no changes were made.");
      const userId = primary?.userId ?? randomUUID();
      const credential = primary?.user.accounts.find((account) => account.providerId === "credential");
      const passwordChanged = !credential?.password || !(await verifyPassword({ hash: credential.password, password: config.ADMIN_PASSWORD }));
      const identityChanged = primary?.user.email !== config.ADMIN_EMAIL;
      if (!primary) {
        await tx.user.create({ data: { id: userId, email: config.ADMIN_EMAIL, name: config.ADMIN_NAME, emailVerified: true, role: "ADMIN", isActive: true } });
        await tx.adminMembership.create({ data: { userId, bootstrapKey: "primary", role: "ADMIN", active: true } });
      } else {
        if (!primary.active || primary.role !== "ADMIN") throw new Error("Primary membership is disabled; refusing to reactivate it implicitly.");
        await tx.user.update({ where: { id: userId }, data: { email: config.ADMIN_EMAIL, name: config.ADMIN_NAME, role: "ADMIN", isActive: true } });
      }
      if (passwordChanged) {
        const password = await hashPassword(config.ADMIN_PASSWORD);
        if (credential) await tx.account.update({ where: { id: credential.id }, data: { password } });
        else await tx.account.create({ data: { id: randomUUID(), userId, providerId: "credential", accountId: userId, password } });
      }
      if (passwordChanged || identityChanged) await tx.session.deleteMany({ where: { userId } });
    }, { timeout: 30000 });
    console.log("Primary admin synchronized. Credentials were not printed.");
  } finally {
    await database.$disconnect();
  }
};

syncPrimaryAdmin().catch(() => {
  console.error("Primary admin sync failed. Check server environment, database migration and account conflicts. No credentials were printed.");
  process.exitCode = 1;
});
