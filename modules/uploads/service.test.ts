import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-uploads-"));
process.env.PGLITE_DIR = "memory://";
process.env.STORAGE_DIR = path.join(dir, "storage");
delete process.env.DATABASE_URL;
delete process.env.R2_ACCOUNT_ID;

type Publisher = import("./policy").Publisher;
const talent: Publisher = { id: "u_talent", accountType: "talent", emailVerified: true, onboardingStage: "done" };
const other: Publisher = { id: "u_other", accountType: "talent", emailVerified: true, onboardingStage: "done" };

let service: typeof import("./service");
let storage: Awaited<ReturnType<typeof import("@/lib/storage").getStorage>>;
let putRoute: typeof import("@/app/api/storage/upload/route").PUT;
let db: ReturnType<typeof import("@/db/client").getDb>;
let schema: typeof import("@/db/schema");

const photo = (width = 1200, height = 900) => sharp({ create: { width, height, channels: 3, background: { r: 30, g: 120, b: 200 } } }).jpeg().toBuffer();

/** What the browser does: PUT the bytes to the presigned URL (the development route stands in for R2). */
async function browserUpload(signed: { url: string; headers: Record<string, string> }, body: Buffer, overrides: Record<string, string> = {}) {
    const { NextRequest } = await import("next/server");
    return putRoute(
        new NextRequest(new URL(signed.url, "http://localhost:3000"), {
            method: "PUT",
            headers: { ...signed.headers, "Content-Length": String(body.length), ...overrides },
            body: new Uint8Array(body),
        }),
    );
}

beforeAll(async () => {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
    db = (await import("@/db/client")).getDb();
    schema = await import("@/db/schema");
    for (const id of [talent.id, other.id]) await db.insert(schema.user).values({ id, name: id, email: `${id}@example.com`, emailVerified: true });
    storage = (await import("@/lib/storage")).getStorage();
    putRoute = (await import("@/app/api/storage/upload/route")).PUT;
    service = await import("./service");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("requesting an upload", () => {
    it("is only for verified talent accounts that finished onboarding", async () => {
        const ask = (actor: Publisher) => service.requestUpload(actor, { contentType: "image/png", size: 1000 }, { storage });
        expect(await ask({ ...talent, accountType: "viewer" })).toEqual({ ok: false, error: "role" });
        expect(await ask({ ...talent, accountType: "business" })).toEqual({ ok: false, error: "role" });
        expect(await ask({ ...talent, emailVerified: false })).toEqual({ ok: false, error: "unverified" });
        expect(await ask({ ...talent, onboardingStage: "focus" })).toEqual({ ok: false, error: "onboarding" });
    });
    it("accepts only images of a sane size", async () => {
        const ask = (contentType: unknown, size: unknown) => service.requestUpload(talent, { contentType, size }, { storage });
        expect(await ask("application/pdf", 1000)).toEqual({ ok: false, error: "invalid_type" });
        expect(await ask("image/gif", 1000)).toEqual({ ok: false, error: "invalid_type" });
        expect(await ask(undefined, 1000)).toEqual({ ok: false, error: "invalid_type" });
        for (const size of [0, -1, 1.5, 10 * 1024 * 1024 + 1, "100", null]) expect(await ask("image/png", size)).toEqual({ ok: false, error: "invalid_size" });
    });
});

describe("the upload pipeline", () => {
    it("request, browser upload, finalize: raw file replaced by processed WebP files", async () => {
        const body = await photo();
        const requested = await service.requestUpload(talent, { contentType: "image/jpeg", size: body.length }, { storage });
        if (!requested.ok) throw new Error("request failed");
        const rawKey = `uploads/${talent.id}/${requested.uploadId}`;

        expect((await browserUpload(requested.upload, body)).status).toBe(200);
        expect(await storage.head(rawKey)).toEqual({ size: body.length });

        const done = await service.finalizeUpload(talent, requested.uploadId, { storage });
        if (!done.ok) throw new Error(`finalize failed: ${done.error}`);
        expect(done.upload.assetKey).toBe(`images/${talent.id}/${requested.uploadId}.webp`);
        expect(done.upload).toMatchObject({ width: 1200, height: 900 });
        expect(await storage.head(done.upload.assetKey)).not.toBeNull();
        expect(await storage.head(done.upload.assetKey.replace(".webp", "_thumb.webp"))).not.toBeNull();
        expect(await storage.head(rawKey)).toBeNull();

        const again = await service.finalizeUpload(talent, requested.uploadId, { storage });
        expect(again).toEqual(done);
    });
    it("the upload route refuses wrong tokens, types and sizes", async () => {
        const body = await photo();
        const requested = await service.requestUpload(talent, { contentType: "image/jpeg", size: body.length }, { storage });
        if (!requested.ok) throw new Error("request failed");
        expect((await browserUpload({ ...requested.upload, url: requested.upload.url.slice(0, -3) + "abc" }, body)).status).toBe(403);
        expect((await browserUpload(requested.upload, body, { "Content-Type": "text/html" })).status).toBe(415);
        expect((await browserUpload(requested.upload, Buffer.concat([body, Buffer.from("x")]))).status).toBe(413);
        expect(await storage.head(`uploads/${talent.id}/${requested.uploadId}`)).toBeNull();
    });
    it("finalize needs an upload that arrived, and belongs to you", async () => {
        const requested = await service.requestUpload(talent, { contentType: "image/png", size: 500 }, { storage });
        if (!requested.ok) throw new Error("request failed");
        expect(await service.finalizeUpload(talent, requested.uploadId, { storage })).toEqual({ ok: false, error: "not_uploaded" });
        expect(await service.finalizeUpload(other, requested.uploadId, { storage })).toEqual({ ok: false, error: "not_found" });
        expect(await service.finalizeUpload(talent, "nope", { storage })).toEqual({ ok: false, error: "not_found" });
        expect(await service.finalizeUpload(talent, 42, { storage })).toEqual({ ok: false, error: "not_found" });
    });
    it("a file that is not really an image is refused and deleted", async () => {
        const fake = Buffer.from("<html>definitely not a jpeg</html>");
        const requested = await service.requestUpload(talent, { contentType: "image/jpeg", size: fake.length }, { storage });
        if (!requested.ok) throw new Error("request failed");
        await browserUpload(requested.upload, fake);
        expect(await service.finalizeUpload(talent, requested.uploadId, { storage })).toEqual({ ok: false, error: "unsupported_image" });
        expect(await storage.head(`uploads/${talent.id}/${requested.uploadId}`)).toBeNull();
        const { eq } = await import("drizzle-orm");
        expect(await db.select().from(schema.upload).where(eq(schema.upload.id, requested.uploadId))).toHaveLength(0);
    });
    it("a file that grew after the request is refused as too large", async () => {
        const requested = await service.requestUpload(talent, { contentType: "image/png", size: 1000 }, { storage });
        if (!requested.ok) throw new Error("request failed");
        await storage.put(`uploads/${talent.id}/${requested.uploadId}`, Buffer.alloc(10 * 1024 * 1024 + 1), { contentType: "image/png" });
        expect(await service.finalizeUpload(talent, requested.uploadId, { storage })).toEqual({ ok: false, error: "too_large" });
        expect(await storage.head(`uploads/${talent.id}/${requested.uploadId}`)).toBeNull();
    });
});

describe("limits", () => {
    it("caps open uploads and uploads per hour", async () => {
        const limited: Publisher = { ...other };
        const { eq } = await import("drizzle-orm");
        await db.delete(schema.upload).where(eq(schema.upload.userId, limited.id));
        for (let i = 0; i < 12; i++) expect((await service.requestUpload(limited, { contentType: "image/png", size: 100 }, { storage })).ok).toBe(true);
        expect(await service.requestUpload(limited, { contentType: "image/png", size: 100 }, { storage })).toEqual({ ok: false, error: "too_many_pending" });

        await db.update(schema.upload).set({ status: "attached" }).where(eq(schema.upload.userId, limited.id));
        for (let i = 0; i < 28; i++) await db.insert(schema.upload).values({ id: `filler${i}`, userId: limited.id, rawKey: `uploads/${limited.id}/filler${i}`, contentType: "image/png", size: 1, status: "attached" });
        expect(await service.requestUpload(limited, { contentType: "image/png", size: 100 }, { storage })).toEqual({ ok: false, error: "rate_limited" });
    });
});

describe("cleanup", () => {
    it("removes unattached uploads older than a day, with their files, and keeps the rest", async () => {
        const { eq, inArray } = await import("drizzle-orm");
        const user = { id: "u_cleanup", accountType: "talent" as const, emailVerified: true, onboardingStage: "done" };
        await db.insert(schema.user).values({ id: user.id, name: "c", email: "c@example.com" });
        const old = new Date(Date.now() - 25 * 60 * 60 * 1000);
        await storage.put("uploads/u_cleanup/old-pending", Buffer.from("x"), { contentType: "image/png" });
        await storage.put("images/u_cleanup/old-ready.webp", Buffer.from("x"), { contentType: "image/webp" });
        await storage.put("images/u_cleanup/old-ready_thumb.webp", Buffer.from("x"), { contentType: "image/webp" });
        await storage.put("images/u_cleanup/old-attached.webp", Buffer.from("x"), { contentType: "image/webp" });
        await db.insert(schema.upload).values([
            { id: "old-pending", userId: user.id, rawKey: "uploads/u_cleanup/old-pending", contentType: "image/png", size: 1, status: "pending", createdAt: old },
            { id: "old-ready", userId: user.id, rawKey: "uploads/u_cleanup/old-ready", contentType: "image/png", size: 1, status: "ready", assetKey: "images/u_cleanup/old-ready.webp", width: 1, height: 1, createdAt: old },
            { id: "old-attached", userId: user.id, rawKey: "uploads/u_cleanup/old-attached", contentType: "image/png", size: 1, status: "attached", assetKey: "images/u_cleanup/old-attached.webp", width: 1, height: 1, createdAt: old },
            { id: "fresh-pending", userId: user.id, rawKey: "uploads/u_cleanup/fresh", contentType: "image/png", size: 1, status: "pending" },
        ]);
        expect(await service.cleanupOrphanUploads({ storage })).toBeGreaterThanOrEqual(2);
        const left = await db.select({ id: schema.upload.id }).from(schema.upload).where(eq(schema.upload.userId, user.id));
        expect(left.map((row) => row.id).sort()).toEqual(["fresh-pending", "old-attached"]);
        expect(await storage.head("uploads/u_cleanup/old-pending")).toBeNull();
        expect(await storage.head("images/u_cleanup/old-ready.webp")).toBeNull();
        expect(await storage.head("images/u_cleanup/old-ready_thumb.webp")).toBeNull();
        expect(await storage.head("images/u_cleanup/old-attached.webp")).not.toBeNull();
        void inArray;
    });
});
