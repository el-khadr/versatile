import { describe, expect, it } from "vitest";
import { ONBOARDING_STAGES } from "./types";
import { stageSchema } from "./schema";
import {
    RESERVED_HANDLES,
    isGeneratedHandle,
    validateOrganizationRole,
    validateSecondarySkills,
    validateSkill, validateDisplayName, validateHandle, validateOrganization } from "./rules";

describe("handle", () => {
    it("accepts lowercase letters, digits and underscore, starting with a letter", () => {
        for (const ok of ["abc", "layla_dev", "a1_b2", "x".repeat(30)]) expect(validateHandle(ok)).toEqual({ ok: true, value: ok });
    });
    it("normalizes case and a leading @", () => {
        expect(validateHandle("  @Layla_Dev ")).toEqual({ ok: true, value: "layla_dev" });
    });
    it("rejects bad shapes", () => {
        for (const bad of ["ab", "x".repeat(31), "1abc", "_abc", "ab-c", "ab c", "عبد", "", "a.b"]) {
            expect(validateHandle(bad)).toEqual({ ok: false, error: "handle_invalid" });
        }
        expect(validateHandle(42)).toEqual({ ok: false, error: "handle_invalid" });
    });
    it("rejects reserved names", () => {
        for (const reserved of ["admin", "explore", "Settings", "@api"]) {
            expect(validateHandle(reserved)).toEqual({ ok: false, error: "handle_reserved" });
        }
        for (const reserved of RESERVED_HANDLES) expect(validateHandle(reserved).ok).toBe(false);
    });
});

describe("generated handles", () => {
    it("recognizes the placeholder shape only", () => {
        expect(isGeneratedHandle("u1a2b3c4d")).toBe(true);
        expect(isGeneratedHandle("layla_dev")).toBe(false);
        expect(isGeneratedHandle("u1a2b3c4d5")).toBe(false);
    });
});

describe("display name", () => {
    it("trims and collapses spaces, keeps Arabic", () => {
        expect(validateDisplayName("  Layla   Hassan ")).toEqual({ ok: true, value: "Layla Hassan" });
        expect(validateDisplayName("ليلى حسن")).toEqual({ ok: true, value: "ليلى حسن" });
    });
    it("enforces 2-50 characters and refuses control characters", () => {
        expect(validateDisplayName("a")).toEqual({ ok: false, error: "name_invalid" });
        expect(validateDisplayName("x".repeat(51))).toEqual({ ok: false, error: "name_invalid" });
        expect(validateDisplayName("ab\u0000cd")).toEqual({ ok: false, error: "name_invalid" });
        expect(validateDisplayName(null)).toEqual({ ok: false, error: "name_invalid" });
    });
});

describe("organization", () => {
    it("enforces 2-80 characters", () => {
        expect(validateOrganization("Naxus")).toEqual({ ok: true, value: "Naxus" });
        expect(validateOrganization("x")).toEqual({ ok: false, error: "organization_invalid" });
        expect(validateOrganization("x".repeat(81))).toEqual({ ok: false, error: "organization_invalid" });
    });
});

describe("skills", () => {
    it("requires a known primary skill", () => {
        expect(validateSkill("design")).toEqual({ ok: true, value: "design" });
        expect(validateSkill("rainbow")).toEqual({ ok: false, error: "skill_required" });
        expect(validateSkill(undefined)).toEqual({ ok: false, error: "skill_required" });
    });
    it("secondary skills are optional, unique, known, not the primary and at most three", () => {
        expect(validateSecondarySkills(undefined, "design")).toEqual({ ok: true, value: [] });
        expect(validateSecondarySkills(["music", "music", "video"], "design")).toEqual({ ok: true, value: ["music", "video"] });
        for (const bad of [["design"], ["rainbow"], ["music", "video", "audio", "writing"], "music", [1]]) {
            expect(validateSecondarySkills(bad, "design")).toEqual({ ok: false, error: "skills_invalid" });
        }
    });
});

describe("organization role", () => {
    it("is owner or representative", () => {
        expect(validateOrganizationRole("owner")).toEqual({ ok: true, value: "owner" });
        expect(validateOrganizationRole("representative")).toEqual({ ok: true, value: "representative" });
        expect(validateOrganizationRole("ceo")).toEqual({ ok: false, error: "organization_role_required" });
        expect(validateOrganizationRole(undefined)).toEqual({ ok: false, error: "organization_role_required" });
    });
});

describe("stages", () => {
    it("schema matches the shared list", () => {
        expect(stageSchema.options).toEqual([...ONBOARDING_STAGES]);
    });
});
