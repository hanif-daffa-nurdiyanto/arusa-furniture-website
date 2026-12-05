import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { getServerConfig, getPrimaryAdminConfig } from "../shared/server/env";
import { getDatabase } from "../shared/server/database";

loadEnvConfig(process.cwd());
let phase = "configuration";
const check = async () => {
  const config = getServerConfig(); const admin = getPrimaryAdminConfig(); const url = new URL(config.DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(new URL(config.BETTER_AUTH_URL).hostname) || !["localhost", "127.0.0.1"].includes(url.hostname) || decodeURIComponent(url.pathname) !== "/arusa-db") throw new Error("Local database/server required.");
  const database = getDatabase(); let cookie = ""; const ip = "192.0.2.189";
  const call = (path: string, method = "GET", body?: unknown, credentials = true, origin = config.BETTER_AUTH_URL) => fetch(config.BETTER_AUTH_URL + path, { method, redirect: "manual", headers: { Origin: origin, Cookie: credentials ? cookie : "", "x-forwarded-for": ip, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  try {
    phase = "anonymous guards";
    assert.equal((await call("/api/admin/cms")).status, 401);
    assert.equal((await call("/api/admin/cms/preview", "POST", {})).status, 401);
    phase = "sign in";
    const signedIn = await call("/api/auth/sign-in/email", "POST", { email: admin.ADMIN_EMAIL, password: admin.ADMIN_PASSWORD });
    assert.equal(signedIn.status, 200);
    cookie = signedIn.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    phase = "workspace";
    const workspaceResponse = await call("/api/admin/cms"); assert.equal(workspaceResponse.status, 200);
    const workspace = await workspaceResponse.json(); assert.equal(workspaceResponse.headers.get("cache-control"), "no-store");
    assert.equal(workspace.storage.driver, process.env.CMS_STORAGE_DRIVER ?? "LOCAL");
    assert.ok(workspace.documents.length >= 21); assert.ok(workspace.media.length >= 39); assert.ok(!JSON.stringify(workspace.media).includes("storageKey"));
    const image = workspace.media.find((item: { mimeType: string }) => item.mimeType === "image/png");
    phase = "private media";
    assert.equal((await call(`/api/media/${image.id}`, "GET", undefined, false)).status, 401);
    const privateMedia = await call(`/api/media/${image.id}`); assert.equal(privateMedia.status, 200); assert.equal(privateMedia.headers.get("content-type"), "image/png");
    const privateBytes = await privateMedia.arrayBuffer();
    const range = await fetch(`${config.BETTER_AUTH_URL}/api/media/${image.id}`, { headers: { Cookie: cookie, Range: "bytes=0-15" } });
    assert.equal(range.status, 206); assert.equal((await range.arrayBuffer()).byteLength, 16);
    phase = "origin and upload guards";
    assert.equal((await call("/api/admin/cms/documents", "POST", { kind: "PRODUCT", slug: "blocked" }, true, "https://untrusted.example.invalid")).status, 403);
    for (const body of [Buffer.from("not an image"), Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')]) {
      const invalid = await fetch(`${config.BETTER_AUTH_URL}/api/admin/cms/media`, { method: "POST", headers: { Origin: config.BETTER_AUTH_URL, Cookie: cookie, "Content-Type": "image/png" }, body });
      assert.equal(invalid.status, 422);
    }
    phase = "field media kind";
    const mediaCount = await database.mediaAsset.count();
    const wrongKind = await fetch(`${config.BETTER_AUTH_URL}/api/admin/cms/media`, { method: "POST", headers: { Origin: config.BETTER_AUTH_URL, Cookie: cookie, "Content-Type": "image/png", "x-media-kind": "VIDEO" }, body: privateBytes });
    assert.equal(wrongKind.status, 422);
    assert.equal(await database.mediaAsset.count(), mediaCount);
    phase = "save validation";
    const product = workspace.documents.find((doc: { kind: string }) => doc.kind === "PRODUCT");
    const revisions = await database.contentRevision.count();
    assert.equal((await call(`/api/admin/cms/documents/${product.id}`, "DELETE", { expectedVersion: product.version })).status, 409);
    assert.equal((await call(`/api/admin/cms/media/${image.id}`, "DELETE")).status, 409);
    assert.equal((await call(`/api/admin/cms/documents/${product.id}`, "PUT", { expectedVersion: product.version + 99, copyReviewed: false, payload: product.draftRevision.payload })).status, 409);
    assert.equal((await call(`/api/admin/cms/documents/${product.id}`, "PUT", { expectedVersion: product.version, copyReviewed: false, payload: { schemaVersion: 17 } })).status, 422);
    assert.equal(await database.contentRevision.count(), revisions);
    const selection = { siteRevisionId: workspace.documents.find((doc: { kind: string }) => doc.kind === "SITE").draftRevisionId, homeRevisionId: workspace.documents.find((doc: { kind: string }) => doc.kind === "HOME").draftRevisionId, expectedSiteVersion: workspace.site.version };
    phase = "preview";
    const preview = await call("/api/admin/cms/preview", "POST", selection); assert.equal(preview.status, 200);
    const result = await preview.json(); assert.equal(result.preview.home.sections.length, 9); assert.equal(result.preview.products.length, 14); assert.ok(!JSON.stringify(result.preview).includes("storageKey"));
    phase = "unreviewed publish guard";
    assert.equal((await call("/api/admin/cms/publish", "POST", selection)).status, 422);
    assert.equal((await call("/api/admin/cms/rollback", "POST", { releaseId: randomUUID(), expectedSiteVersion: workspace.site.version })).status, 404);
    const site = await database.site.findUniqueOrThrow({ where: { id: "arusa" } });
    assert.equal(site.version, workspace.site.version); assert.equal(site.publishedReleaseId, workspace.site.publishedReleaseId);
    phase = "dashboard";
    const page = await call("/admin"); const html = await page.text(); assert.equal(page.status, 200); assert.ok(html.includes("Ruang untuk cerita yang baik.")); assert.ok(!html.includes(admin.ADMIN_PASSWORD));
    console.log("CMS HTTP checks passed: admin/origin guards, private/range media, upload rejection, stale/invalid saves, real fixture preview, review-gated publish and dashboard. No content edits or publication performed.");
  } finally {
    if (cookie) await call("/api/auth/sign-out", "POST", {});
    await database.rateLimit.deleteMany({ where: { key: { contains: ip } } });
    await database.$disconnect();
  }
};
check().catch(() => { console.error(`CMS HTTP checks failed at ${phase}. Secrets and payloads withheld.`); process.exitCode = 1; });
