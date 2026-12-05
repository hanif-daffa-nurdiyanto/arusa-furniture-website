import "server-only";
import { z } from "zod";

const runtimeSchema = z.object({
  DATABASE_URL: z.url().refine((value) => ["postgres:", "postgresql:"].includes(new URL(value).protocol)),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().refine((value) => {
    const url = new URL(value);
    return url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password && (url.protocol === "https:" || (process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)));
  }),
});

const getServerConfig = () => {
  const result = runtimeSchema.safeParse(process.env);
  if (!result.success) throw new Error("Admin server configuration is incomplete or invalid.");
  return result.data;
};

const getPrimaryAdminConfig = () => {
  const result = z.object({
    ADMIN_EMAIL: z.email().transform((value) => value.toLowerCase()),
    ADMIN_NAME: z.string().trim().min(1).max(120),
    ADMIN_PASSWORD: z.string().min(16).max(128),
  }).safeParse(process.env);
  if (!result.success) throw new Error("Primary admin environment is incomplete or invalid.");
  return result.data;
};

export { getServerConfig, getPrimaryAdminConfig };
