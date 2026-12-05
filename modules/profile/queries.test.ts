import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-profile-"));
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;

let queries: typeof import("./queries");
let repo: typeof import("@/modules/showcase/db-repository").dbShowcaseRepository;

beforeAll(async () => {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
    const { getDb } = await import("@/db/client");
    const schema = await import("@/db/schema");
    const db = getDb();
    const people = [
        { id: "u1", handle: "layla_dev", name: "Layla Hassan", type: "talent", skill: "design", secondary: ["music"], org: null, stage: "done" },
        { id: "u2", handle: "omar_makes", name: "Omar Said", type: "talent", skill: "crafts", secondary: [], org: null, stage: "done" },
        { id: "u3", handle: "naxus", name: "Naxus Team", type: "business", skill: null, secondary: [], org: "Naxus Technologies", stage: "done" },
        { id: "u4", handle: "just_viewing", name: "Layla Viewer", type: "viewer", skill: null, secondary: [], org: null, stage: "done" },
        { id: "u5", handle: "half_done", name: "Layla Unfinished", type: "talent", skill: "design", secondary: [], org: null, stage: "identity" },
        { id: "u6", handle: "percent_fan", name: "100% Honest", type: "talent", skill: "video", secondary: [], org: null, stage: "done" },
    ];
    for (const p of people) {
        await db.insert(schema.user).values({ id: p.id, name: p.name, email: `${p.id}@example.com`, emailVerified: true });
        await db.insert(schema.profile).values({
            userId: p.id, handle: p.handle, displayName: p.name, accountType: p.type, skill: p.skill, secondarySkills: p.secondary,
            organization: p.org, organizationRole: p.org ? "owner" : null, onboardingStage: p.stage,
        });
    }
    await db.insert(schema.badge).values({ id: "b1", userId: "u1", type: "identity" });
    await db.insert(schema.showcaseCard).values([
        { id: "c1", ownerId: "u1", skill: "design", headline: "Brand identity for a roaster", status: "published" },
        { id: "c2", ownerId: "u1", skill: "music", headline: "Soundtrack for a short film", status: "published" },
        { id: "c3", ownerId: "u1", skill: "design", headline: "Brand secrets (draft)", status: "draft" },
    ]);
    await db.insert(schema.coffeeInvitation).values([
        { id: "i1", senderId: "u3", cardId: "c1", createdAt: new Date("2030-01-01") },
        { id: "i2", senderId: "u3", cardId: "c2", createdAt: new Date("2030-01-02") },
        { id: "i3", senderId: "u2", cardId: "c1", createdAt: new Date("2030-01-03") },
    ]);
    queries = await import("./queries");
    repo = (await import("@/modules/showcase/db-repository")).dbShowcaseRepository;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("public profile", () => {
    it("returns the public fields and the badge", async () => {
        expect(await queries.getPublicProfile("layla_dev")).toMatchObject({
            handle: "layla_dev", displayName: "Layla Hassan", accountType: "talent", skill: "design", secondarySkills: ["music"], badge: "identity", organization: null,
        });
        expect(await queries.getPublicProfile("naxus")).toMatchObject({ accountType: "business", organization: "Naxus Technologies", organizationRole: "owner", badge: null });
    });
    it("does not exist until onboarding is done, or for unknown handles", async () => {
        expect(await queries.getPublicProfile("half_done")).toBeNull();
        expect(await queries.getPublicProfile("nobody")).toBeNull();
    });
    it("does not expose private fields", async () => {
        const result = await queries.getPublicProfile("layla_dev");
        expect(Object.keys(result!).sort()).toEqual(
            ["accountType", "avatarKey", "badge", "displayName", "handle", "memberSince", "organization", "organizationRole", "secondarySkills", "skill", "userId"],
        );
    });
});

describe("search", () => {
    it("normalizes the query", () => {
        expect(queries.normalizeQuery("  lay   la ")).toBe("lay la");
        expect(queries.normalizeQuery("a")).toBe("");
        expect(queries.normalizeQuery(undefined)).toBe("");
        expect(queries.normalizeQuery("x".repeat(100))).toHaveLength(queries.SEARCH_MAX);
    });
    it("finds talent and business accounts by name, handle or organization", async () => {
        expect((await queries.searchPeople({ query: "layla" })).map((p) => p.handle)).toEqual(["layla_dev"]);
        expect((await queries.searchPeople({ query: "OMAR" })).map((p) => p.handle)).toEqual(["omar_makes"]);
        expect((await queries.searchPeople({ query: "technologies" })).map((p) => p.handle)).toEqual(["naxus"]);
        expect((await queries.searchPeople({ query: "makes" })).map((p) => p.handle)).toEqual(["omar_makes"]);
    });
    it("leaves out viewers and unfinished accounts", async () => {
        const handles = (await queries.searchPeople({ query: "layla" })).map((p) => p.handle);
        expect(handles).not.toContain("just_viewing");
        expect(handles).not.toContain("half_done");
    });
    it("filters by primary or secondary field", async () => {
        expect((await queries.searchPeople({ skill: "design" })).map((p) => p.handle)).toEqual(["layla_dev"]);
        expect((await queries.searchPeople({ skill: "music" })).map((p) => p.handle)).toEqual(["layla_dev"]);
        expect((await queries.searchPeople({ skill: "crafts", query: "omar" })).map((p) => p.handle)).toEqual(["omar_makes"]);
        expect(await queries.searchPeople({ skill: "crafts", query: "layla" })).toEqual([]);
    });
    it("returns nothing without a usable query or field", async () => {
        expect(await queries.searchPeople({})).toEqual([]);
        expect(await queries.searchPeople({ query: "a" })).toEqual([]);
    });
    it("treats wildcard characters as plain text", async () => {
        expect(queries.likePattern("100%_x\\")).toBe("%100\\%\\_x\\\\%");
        expect((await queries.searchPeople({ query: "100%" })).map((p) => p.handle)).toEqual(["percent_fan"]);
        expect(await queries.searchPeople({ query: "%%" })).toEqual([]);
        expect(await queries.searchPeople({ query: "__" })).toEqual([]);
    });
    it("finds published cards by headline, and never drafts", async () => {
        expect((await repo.list({ query: "brand" })).items.map((c) => c.id)).toEqual(["c1"]);
        expect((await repo.list({ query: "soundtrack", skill: "music" })).items.map((c) => c.id)).toEqual(["c2"]);
        expect((await repo.list({ query: "secrets" })).items).toEqual([]);
        expect((await repo.list({ query: "100%" })).items).toEqual([]);
    });
});

describe("invitations", () => {
    it("lists what was sent to your cards, newest first, with the sender", async () => {
        const mine = await queries.listInvitationsFor("u1");
        expect(mine.map((i) => i.id)).toEqual(["i3", "i2", "i1"]);
        expect(mine[0].sender.handle).toBe("omar_makes");
        expect(mine[1]).toMatchObject({ cardId: "c2", cardHeadline: "Soundtrack for a short film", sender: { handle: "naxus", displayName: "Naxus Team", organization: "Naxus Technologies", organizationRole: "owner" } });
    });
    it("shows nobody else's", async () => {
        expect(await queries.listInvitationsFor("u2")).toEqual([]);
        expect((await queries.listInvitationsFor("u3")).map((i) => i.id)).toEqual([]);
    });
});
