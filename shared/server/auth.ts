import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { getDatabase } from "./database";
import { getServerConfig } from "./env";

const createAuth = () => {
  const config = getServerConfig();
  const database = getDatabase();
  return betterAuth({
    appName: "Arusa Admin",
    baseURL: config.BETTER_AUTH_URL,
    secret: config.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(config.BETTER_AUTH_URL).origin],
    database: prismaAdapter(database, { provider: "postgresql" }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8, maxPasswordLength: 128 },
    session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 15, cookieCache: { enabled: false } },
    advanced: { cookiePrefix: "arusa-admin" },
    rateLimit: { enabled: true, storage: "database", window: 60, max: 30, customRules: { "/sign-in/email": { window: 60, max: 5 } } },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const user = await database.user.findUnique({ where: { id: session.userId }, select: { isActive: true } });
            if (!user?.isActive) throw new APIError("FORBIDDEN", { message: "CMS access unavailable." });
          },
        },
      },
    },
  });
};

let authInstance: ReturnType<typeof createAuth> | undefined;
const getAuth = () => (authInstance ??= createAuth());

export { getAuth };
