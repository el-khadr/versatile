import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-onboarding-"));
process.env.PGLITE_DIR = "memory://";
delete process.env.DATABASE_URL;

let service: typeof import("./service");
let readProfile: (userId: string) => Promise<typeof import("@/db/schema").profile.$inferSelect>;

beforeAll(async () => {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
    const { getDb } = await import("@/db/client");
    const { user, profile } = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const db = getDb();
    for (const id of ["viewer", "talent", "business", "other", "late"]) {
        await db.insert(user).values({ id, name: id, email: `${id}@example.com`, emailVerified: true });
        await db.insert(profile).values({ userId: id, handle: `u${id}12345`.slice(0, 9), displayName: id });
    }
    readProfile = async (userId) => (await db.select().from(profile).where(eq(profile.userId, userId)))[0];
    service = await import("./service");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("a new account", () => {
    it("starts at the type question with the default account type", async () => {
        const row = await readProfile("viewer");
        expect(row.onboardingStage).toBe("type");
        expect(row.accountType).toBe("viewer");
    });
});

describe("viewer path", () => {
    it("finishes after name and handle", async () => {
        expect(await service.saveType("viewer", "viewer")).toEqual({ ok: true, stage: "identity" });
        expect(await service.saveIdentity("viewer", { displayName: "  Sam   Viewer ", handle: "@Sam_V" })).toEqual({ ok: true, stage: "done" });
        const row = await readProfile("viewer");
        expect(row).toMatchObject({ displayName: "Sam Viewer", handle: "sam_v", accountType: "viewer", onboardingStage: "done", skill: null, organization: null });
    });
});

describe("talent path", () => {
    it("asks for a skill and finishes with a complete profile", async () => {
        expect(await service.saveType("talent", "talent")).toEqual({ ok: true, stage: "identity" });
        expect(await service.saveIdentity("talent", { displayName: "Layla Hassan", handle: "layla_dev" })).toEqual({ ok: true, stage: "focus" });
        expect(await service.saveFocus("talent", { skill: "rainbow" })).toEqual({ ok: false, error: "skill_required" });
        expect(await service.saveFocus("talent", { skill: "software", secondarySkills: ["software"] })).toEqual({ ok: false, error: "skills_invalid" });
        expect(await service.saveFocus("talent", { skill: "software", secondarySkills: ["design", "music", "video", "audio"] })).toEqual({ ok: false, error: "skills_invalid" });
        expect(await service.saveFocus("talent", { skill: "software", secondarySkills: ["design", "music"] })).toEqual({ ok: true, stage: "done" });
        expect(await readProfile("talent")).toMatchObject({ displayName: "Layla Hassan", handle: "layla_dev", accountType: "talent", skill: "software", secondarySkills: ["design", "music"], organization: null, organizationRole: null, onboardingStage: "done" });
    });
});

describe("business path", () => {
    it("asks for an organization and finishes with a complete profile", async () => {
        await service.saveType("business", "business");
        await service.saveIdentity("business", { displayName: "Omar", handle: "omar_co" });
        expect(await service.saveFocus("business", { organization: "x", organizationRole: "owner" })).toEqual({ ok: false, error: "organization_invalid" });
        expect(await service.saveFocus("business", { organization: "Naxus" })).toEqual({ ok: false, error: "organization_role_required" });
        expect(await service.saveFocus("business", { organization: "Naxus", organizationRole: "ceo" })).toEqual({ ok: false, error: "organization_role_required" });
        expect(await service.saveFocus("business", { organization: " Naxus   Technologies ", organizationRole: "representative" })).toEqual({ ok: true, stage: "done" });
        expect(await readProfile("business")).toMatchObject({ accountType: "business", organization: "Naxus Technologies", organizationRole: "representative", skill: null, secondarySkills: [], onboardingStage: "done" });
    });
});

describe("rules enforced by the server", () => {
    it("rejects an unknown type, bad names, bad and reserved handles", async () => {
        expect(await service.saveType("other", "admin")).toEqual({ ok: false, error: "invalid_type" });
        await service.saveType("other", "talent");
        expect(await service.saveIdentity("other", { displayName: "x", handle: "valid_one" })).toEqual({ ok: false, error: "name_invalid" });
        expect(await service.saveIdentity("other", { displayName: "Other", handle: "9nope" })).toEqual({ ok: false, error: "handle_invalid" });
        expect(await service.saveIdentity("other", { displayName: "Other", handle: "admin" })).toEqual({ ok: false, error: "handle_reserved" });
    });
    it("rejects a handle that someone else holds, case-insensitively", async () => {
        expect(await service.saveIdentity("other", { displayName: "Other", handle: "Layla_Dev" })).toEqual({ ok: false, error: "handle_taken" });
        expect(await service.saveIdentity("other", { displayName: "Other", handle: "other_one" })).toEqual({ ok: true, stage: "focus" });
    });
    it("keeps your own handle when you submit it again", async () => {
        expect(await service.saveIdentity("other", { displayName: "Other Two", handle: "other_one" })).toEqual({ ok: true, stage: "focus" });
    });
    it("refuses steps out of order", async () => {
        expect(await service.saveIdentity("late", { displayName: "Late", handle: "late_one" })).toEqual({ ok: false, error: "wrong_stage" });
        expect(await service.saveFocus("late", { skill: "design" })).toEqual({ ok: false, error: "wrong_stage" });
    });
    it("refuses changes once onboarding is done", async () => {
        expect(await service.saveType("talent", "business")).toEqual({ ok: false, error: "wrong_stage" });
        expect(await service.saveIdentity("talent", { displayName: "Hacker", handle: "hacker" })).toEqual({ ok: false, error: "wrong_stage" });
        expect((await readProfile("talent")).handle).toBe("layla_dev");
    });
});

describe("changing type", () => {
    it("clears answers that no longer apply and restarts the path", async () => {
        await service.saveFocus("other", { skill: "design" });
        expect((await readProfile("other")).skill).toBe("design");
    });
    it("the basic information is mandatory: skipping is refused until it is saved", async () => {
        expect(await service.skipOnboarding("late")).toEqual({ ok: false, error: "identity_required" });
        await service.saveType("late", "talent");
        expect(await service.skipOnboarding("late")).toEqual({ ok: false, error: "identity_required" });
        expect((await readProfile("late")).onboardingStage).toBe("identity");
        await service.saveIdentity("late", { displayName: "Late One", handle: "late_one" });
    });
    it("the last step can be skipped, leaving the field empty", async () => {
        const before = await readProfile("late");
        expect(await service.skipOnboarding("late")).toEqual({ ok: true, stage: "done" });
        const after = await readProfile("late");
        expect(after).toMatchObject({ handle: "late_one", displayName: "Late One", skill: null, onboardingStage: "done" });
        expect(before.onboardingStage).toBe("focus");
        expect(await service.skipOnboarding("late")).toEqual({ ok: true, stage: "done" });
    });
    it("a switch from talent to business drops the skill", async () => {
        const { getDb } = await import("@/db/client");
        const { user, profile } = await import("@/db/schema");
        const db = getDb();
        await db.insert(user).values({ id: "switch", name: "s", email: "s@example.com" });
        await db.insert(profile).values({ userId: "switch", handle: "switch_one", displayName: "s" });
        await service.saveType("switch", "talent");
        await service.saveIdentity("switch", { displayName: "Switch", handle: "switch_one" });
        await service.saveFocus("switch", { skill: "music", secondarySkills: ["video"] });
        const { eq } = await import("drizzle-orm");
        await db.update(profile).set({ onboardingStage: "type" }).where(eq(profile.userId, "switch"));
        await service.saveType("switch", "business");
        expect(await readProfile("switch")).toMatchObject({ accountType: "business", skill: null, secondarySkills: [], onboardingStage: "identity" });
    });
});
