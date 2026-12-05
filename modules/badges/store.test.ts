import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-badges-"));
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;

let store: typeof import("./store");

beforeAll(async () => {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
    const { getDb } = await import("@/db/client");
    const { user } = await import("@/db/schema");
    await getDb().insert(user).values([
        { id: "u1", name: "One", email: "one@example.com" },
        { id: "u2", name: "Two", email: "two@example.com" },
    ]);
    store = await import("./store");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("badge store", () => {
    it("nobody has a badge until one is granted", async () => {
        expect(await store.topBadgeFor("u1")).toBeNull();
    });
    it("grants once per type and shows it", async () => {
        expect(await store.grantBadge("u1", "identity", "manual")).toBe(true);
        expect(await store.grantBadge("u1", "identity")).toBe(false);
        expect(await store.topBadgeFor("u1")).toBe("identity");
        expect(await store.topBadgeFor("u2")).toBeNull();
    });
    it("stores types that are not visible yet without showing them", async () => {
        expect(await store.grantBadge("u2", "paid")).toBe(true);
        expect(await store.topBadgeFor("u2")).toBeNull();
    });
    it("revokes, and allows granting again afterwards", async () => {
        expect(await store.revokeBadge("u1", "identity")).toBe(true);
        expect(await store.revokeBadge("u1", "identity")).toBe(false);
        expect(await store.topBadgeFor("u1")).toBeNull();
        expect(await store.grantBadge("u1", "identity")).toBe(true);
        expect(await store.topBadgeFor("u1")).toBe("identity");
    });
    it("rejects unknown types at the database", async () => {
        const { getDb } = await import("@/db/client");
        const { badge } = await import("@/db/schema");
        await expect(getDb().insert(badge).values({ id: "x", userId: "u1", type: "rainbow" })).rejects.toThrow();
    });
});
