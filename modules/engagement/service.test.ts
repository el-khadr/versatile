import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ShowcaseRepository } from "@/modules/showcase/repository";
import type { ShowcaseCard } from "@/modules/showcase/schema";
import { COFFEE_DAILY_LIMIT, LIKE_DAILY_LIMIT, type Actor } from "./policy";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-test-"));
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;

function makeCard(id: string, ownerId: string, openToCoffee = true) {
    return { id, owner: { id: ownerId }, openToCoffee } as unknown as ShowcaseCard;
}
const CARDS = new Map<string, ShowcaseCard>();
const cards: Pick<ShowcaseRepository, "getById"> = { getById: async (id) => CARDS.get(id) ?? null };

const viewer: Actor = { id: "u_viewer", accountType: "viewer", emailVerified: true };
const talent: Actor = { id: "u_talent", accountType: "talent", emailVerified: true };
const business: Actor = { id: "u_business", accountType: "business", emailVerified: true };

let service: typeof import("./service");
let store: typeof import("./store");

beforeAll(async () => {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
    const { getDb } = await import("@/db/client");
    const { user, profile } = await import("@/db/schema");
    const db = getDb();
    for (const actor of [viewer, talent, business, { id: "u_owner", accountType: "talent" as const }]) {
        await db.insert(user).values({ id: actor.id, name: actor.id, email: `${actor.id}@example.com`, emailVerified: true });
        await db.insert(profile).values({ userId: actor.id, handle: actor.id.replace("u_", "h_"), displayName: actor.id, accountType: actor.accountType });
    }
    for (let i = 0; i < LIKE_DAILY_LIMIT + 2; i++) CARDS.set(`c${i}`, makeCard(`c${i}`, "u_owner", i % 7 !== 0));
    CARDS.set("own", makeCard("own", "u_viewer"));
    service = await import("./service");
    store = await import("./store");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("account type column", () => {
    it("defaults to viewer and rejects unknown values", async () => {
        const { getDb } = await import("@/db/client");
        const { user, profile } = await import("@/db/schema");
        const { eq } = await import("drizzle-orm");
        const db = getDb();
        await db.insert(user).values({ id: "u_default", name: "d", email: "d@example.com" });
        await db.insert(profile).values({ userId: "u_default", handle: "h_default", displayName: "d" });
        const [row] = await db.select().from(profile).where(eq(profile.userId, "u_default"));
        expect(row.accountType).toBe("viewer");
        await expect(db.update(profile).set({ accountType: "admin" }).where(eq(profile.userId, "u_default"))).rejects.toThrow();
    });
});

describe("likes", () => {
    it("viewer and talent can like, and liking twice stays one row", async () => {
        expect(await service.setLike(viewer, "c1", true, { cards })).toEqual({ ok: true });
        expect(await service.setLike(viewer, "c1", true, { cards })).toEqual({ ok: true });
        expect(await service.setLike(talent, "c1", true, { cards })).toEqual({ ok: true });
        expect(await store.likedCardIds(viewer.id, ["c1", "c2"])).toEqual(["c1"]);
    });
    it("business is refused even when calling the server directly", async () => {
        expect(await service.setLike(business, "c1", true, { cards })).toEqual({ ok: false, error: "role" });
        expect(await store.likedCardIds(business.id, ["c1"])).toEqual([]);
    });
    it("own card, unknown card and unverified email are refused", async () => {
        expect(await service.setLike(viewer, "own", true, { cards })).toEqual({ ok: false, error: "own_card" });
        expect(await service.setLike(viewer, "nope", true, { cards })).toEqual({ ok: false, error: "not_found" });
        expect(await service.setLike({ ...viewer, emailVerified: false }, "c2", true, { cards })).toEqual({ ok: false, error: "unverified" });
    });
    it("unliking removes the row", async () => {
        expect(await service.setLike(viewer, "c1", false, { cards })).toEqual({ ok: true });
        expect(await store.likedCardIds(viewer.id, ["c1"])).toEqual([]);
    });
    it("stops at the daily limit", async () => {
        const heavy: Actor = { ...talent, id: "u_viewer" };
        let ok = 0;
        for (let i = 0; i < LIKE_DAILY_LIMIT + 1; i++) {
            const result = await service.setLike(heavy, `c${i}`, true, { cards });
            if (result.ok) ok++;
            else expect(result).toEqual({ ok: false, error: "rate_limited" });
        }
        expect(ok).toBe(LIKE_DAILY_LIMIT);
    });
});

describe("coffee invitations", () => {
    it("only business can invite, and only on open cards", async () => {
        expect(await service.sendCoffeeInvitation(business, "c1", { cards })).toEqual({ ok: true });
        expect(await service.sendCoffeeInvitation(viewer, "c1", { cards })).toEqual({ ok: false, error: "role" });
        expect(await service.sendCoffeeInvitation(talent, "c1", { cards })).toEqual({ ok: false, error: "role" });
        expect(await service.sendCoffeeInvitation(business, "c7", { cards })).toEqual({ ok: false, error: "closed" });
        expect(await store.invitedCardIds(business.id, ["c1", "c2"])).toEqual(["c1"]);
    });
    it("inviting the same card twice keeps one invitation", async () => {
        expect(await service.sendCoffeeInvitation(business, "c1", { cards })).toEqual({ ok: true });
        const { getDb } = await import("@/db/client");
        const { coffeeInvitation } = await import("@/db/schema");
        const { eq } = await import("drizzle-orm");
        const rows = await getDb().select().from(coffeeInvitation).where(eq(coffeeInvitation.senderId, business.id));
        expect(rows).toHaveLength(1);
    });
    it("stops at the daily limit", async () => {
        const ids = [...CARDS.keys()].filter((id) => id !== "own" && Number(id.slice(1)) % 7 !== 0 && id !== "c1");
        let ok = 1;
        for (const id of ids.slice(0, COFFEE_DAILY_LIMIT + 2)) {
            const result = await service.sendCoffeeInvitation(business, id, { cards });
            if (result.ok) ok++;
            else expect(result).toEqual({ ok: false, error: "rate_limited" });
        }
        expect(ok).toBe(COFFEE_DAILY_LIMIT);
    });
});
