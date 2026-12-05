import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { hashPassword } from "better-auth/crypto";
import { getDatabase } from "../shared/server/database";
import { getPrimaryAdminConfig, getServerConfig } from "../shared/server/env";

loadEnvConfig(process.cwd());

const check = async () => {
  const { BETTER_AUTH_URL: base } = getServerConfig();
  const databaseUrl = new URL(getServerConfig().DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(new URL(base).hostname) || !["localhost", "127.0.0.1"].includes(databaseUrl.hostname) || decodeURIComponent(databaseUrl.pathname) !== "/arusa-db") {
    throw new Error("Auth checks require the dedicated local development database.");
  }
  const primary = getPrimaryAdminConfig();
  const database = getDatabase();
  const foreignId = randomUUID();
  const foreignEmail = `auth-check-${foreignId}@example.invalid`;
  const foreignPassword = randomBytes(24).toString("base64url");
  const ip = "192.0.2.187";
  const request = (path: string, body: object, cookie = "", origin = base) => fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin, Cookie: cookie, "x-forwarded-for": ip }, body: JSON.stringify(body), redirect: "manual" });
  const getMe = (cookie = "") => fetch(`${base}/api/admin/me`, { headers: { Cookie: cookie }, cache: "no-store" });
  const cookieOf = (response: Response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const clearLimit = () => database.rateLimit.deleteMany({ where: { key: { contains: ip } } });
  const sync = (password: string) => execFileSync(process.execPath, ["--conditions=react-server", "--import", "tsx", "scripts/sync-primary-admin.ts"], { cwd: process.cwd(), env: { ...process.env, ADMIN_PASSWORD: password }, stdio: "pipe" });
  let rotated = false;
  try {
    assert.equal((await getMe()).status, 401);
    assert.equal((await request("/api/auth/sign-up/email", {})).status, 404);
    const badOrigin = await request("/api/auth/sign-in/email", { email: primary.ADMIN_EMAIL, password: primary.ADMIN_PASSWORD }, "", "https://untrusted.example.invalid");
    assert.equal(badOrigin.status, 403);
    await clearLimit();
    const wrong = await request("/api/auth/sign-in/email", { email: primary.ADMIN_EMAIL, password: foreignPassword });
    assert.equal(wrong.status, 401);
    const signedIn = await request("/api/auth/sign-in/email", { email: primary.ADMIN_EMAIL, password: primary.ADMIN_PASSWORD });
    assert.equal(signedIn.status, 200);
    assert.ok(signedIn.headers.getSetCookie().some((cookie) => cookie.includes("HttpOnly") && cookie.includes("arusa-admin")));
    const cookie = cookieOf(signedIn);
    const me = await getMe(cookie);
    assert.equal(me.status, 200);
    assert.equal((await me.json()).admin.email, primary.ADMIN_EMAIL);
    const before = await database.adminMembership.findUniqueOrThrow({ where: { bootstrapKey: "primary" } });
    sync(primary.ADMIN_PASSWORD);
    assert.equal((await getMe(cookie)).status, 200, "Unchanged env sync must preserve sessions");
    const nextPassword = randomBytes(24).toString("base64url");
    sync(nextPassword); rotated = true;
    assert.equal((await getMe(cookie)).status, 401, "Rotation must revoke previous sessions");
    await clearLimit();
    const rotatedLogin = await request("/api/auth/sign-in/email", { email: primary.ADMIN_EMAIL, password: nextPassword });
    assert.equal(rotatedLogin.status, 200);
    sync(primary.ADMIN_PASSWORD); rotated = false;
    const after = await database.adminMembership.findUniqueOrThrow({ where: { bootstrapKey: "primary" } });
    assert.equal(before.userId, after.userId, "Sync must retain primary identity");
    await clearLimit();
    const finalLogin = await request("/api/auth/sign-in/email", { email: primary.ADMIN_EMAIL, password: primary.ADMIN_PASSWORD });
    assert.equal(finalLogin.status, 200);
    const finalCookie = cookieOf(finalLogin);
    assert.equal((await request("/api/auth/sign-out", {}, finalCookie)).status, 200);
    assert.equal((await getMe(finalCookie)).status, 401);
    await database.user.create({ data: { id: foreignId, name: "Temporary auth check", email: foreignEmail, emailVerified: true, accounts: { create: { id: randomUUID(), accountId: foreignId, providerId: "credential", password: await hashPassword(foreignPassword) } } } });
    await clearLimit();
    assert.equal((await request("/api/auth/sign-in/email", { email: foreignEmail, password: foreignPassword })).status, 403);
    assert.equal(await database.session.count({ where: { userId: foreignId } }), 0);
    await clearLimit();
    const attempts: number[] = [];
    for (let index = 0; index < 6; index++) attempts.push((await request("/api/auth/sign-in/email", { email: primary.ADMIN_EMAIL, password: foreignPassword })).status);
    assert.equal(attempts[5], 429);
    console.log("Admin auth checks passed: login/logout, membership denial, signup/origin guards, rate limit, idempotent env sync and rotation/session revocation. Secrets withheld.");
  } finally {
    if (rotated) sync(primary.ADMIN_PASSWORD);
    await database.user.deleteMany({ where: { id: foreignId } });
    await clearLimit();
    await database.$disconnect();
  }
};

check().catch(() => {
  console.error("Admin auth checks failed. Secrets and response payloads withheld.");
  process.exitCode = 1;
});
