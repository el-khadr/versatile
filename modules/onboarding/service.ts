import { and, eq, ne } from "drizzle-orm";
import { getDb } from "@/db/client";
import { profile } from "@/db/schema";
import { roleSchema } from "@/modules/showcase/schema";
import {
    validateDisplayName,
    validateHandle,
    validateOrganization,
    validateOrganizationRole,
    validateSecondarySkills,
    validateSkill,
} from "./rules";
import type { OnboardingStage } from "./schema";

export type OnboardingError =
    | "invalid_type"
    | "name_invalid"
    | "handle_invalid"
    | "handle_reserved"
    | "handle_taken"
    | "skill_required"
    | "skills_invalid"
    | "organization_invalid"
    | "organization_role_required"
    | "identity_required"
    | "wrong_stage"
    | "not_found";

export type OnboardingResult = { ok: true; stage: OnboardingStage } | { ok: false; error: OnboardingError };

const fail = (error: OnboardingError): OnboardingResult => ({ ok: false, error });
const done = (stage: OnboardingStage): OnboardingResult => ({ ok: true, stage });

function isUniqueViolation(error: unknown) {
    const code = (error as { code?: string })?.code ?? (error as { cause?: { code?: string } })?.cause?.code;
    return code === "23505";
}

async function load(userId: string) {
    const [row] = await getDb().select().from(profile).where(eq(profile.userId, userId)).limit(1);
    return row ?? null;
}

/** Choosing a type restarts the path: later answers depend on it, and answers that no longer apply are cleared. */
export async function saveType(userId: string, accountType: unknown): Promise<OnboardingResult> {
    const parsed = roleSchema.safeParse(accountType);
    if (!parsed.success) return fail("invalid_type");
    const current = await load(userId);
    if (!current) return fail("not_found");
    if (current.onboardingStage === "done") return fail("wrong_stage");

    await getDb()
        .update(profile)
        .set({
            accountType: parsed.data,
            skill: parsed.data === "talent" ? current.skill : null,
            secondarySkills: parsed.data === "talent" ? current.secondarySkills : [],
            organization: parsed.data === "business" ? current.organization : null,
            organizationRole: parsed.data === "business" ? current.organizationRole : null,
            onboardingStage: "identity",
            updatedAt: new Date(),
        })
        .where(eq(profile.userId, userId));
    return done("identity");
}

/** Name and handle. A viewer has nothing else to answer, so this finishes their onboarding. */
export async function saveIdentity(userId: string, input: { displayName: unknown; handle: unknown }): Promise<OnboardingResult> {
    const current = await load(userId);
    if (!current) return fail("not_found");
    if (current.onboardingStage === "done" || current.onboardingStage === "type") return fail("wrong_stage");

    const name = validateDisplayName(input.displayName);
    if (!name.ok) return fail("name_invalid");
    const handle = validateHandle(input.handle);
    if (!handle.ok) return fail(handle.error as OnboardingError);

    const [taken] = await getDb()
        .select({ userId: profile.userId })
        .from(profile)
        .where(and(eq(profile.handle, handle.value), ne(profile.userId, userId)))
        .limit(1);
    if (taken) return fail("handle_taken");

    const next: OnboardingStage = current.accountType === "viewer" ? "done" : "focus";
    try {
        await getDb()
            .update(profile)
            .set({ displayName: name.value, handle: handle.value, onboardingStage: next, updatedAt: new Date() })
            .where(eq(profile.userId, userId));
    } catch (error) {
        if (isUniqueViolation(error)) return fail("handle_taken");
        throw error;
    }
    return done(next);
}

/**
 * Talent: a primary skill (required) and optional secondary skills. Business: the organization and the person's role in it
 * (owner, or a partner/delegate acting for it). Finishes onboarding.
 */
export async function saveFocus(
    userId: string,
    input: { skill?: unknown; secondarySkills?: unknown; organization?: unknown; organizationRole?: unknown },
): Promise<OnboardingResult> {
    const current = await load(userId);
    if (!current) return fail("not_found");
    if (current.onboardingStage !== "focus") return fail("wrong_stage");

    if (current.accountType === "talent") {
        const skill = validateSkill(input.skill);
        if (!skill.ok) return fail("skill_required");
        const secondary = validateSecondarySkills(input.secondarySkills, skill.value);
        if (!secondary.ok) return fail("skills_invalid");
        await getDb()
            .update(profile)
            .set({
                skill: skill.value,
                secondarySkills: secondary.value,
                organization: null,
                organizationRole: null,
                onboardingStage: "done",
                updatedAt: new Date(),
            })
            .where(eq(profile.userId, userId));
        return done("done");
    }

    if (current.accountType === "business") {
        const organization = validateOrganization(input.organization);
        if (!organization.ok) return fail("organization_invalid");
        const role = validateOrganizationRole(input.organizationRole);
        if (!role.ok) return fail("organization_role_required");
        await getDb()
            .update(profile)
            .set({
                organization: organization.value,
                organizationRole: role.value,
                skill: null,
                secondarySkills: [],
                onboardingStage: "done",
                updatedAt: new Date(),
            })
            .where(eq(profile.userId, userId));
        return done("done");
    }

    return fail("wrong_stage");
}

/** Only the last, optional step can be skipped: the basic information (type, name, handle) is mandatory. */
export async function skipOnboarding(userId: string): Promise<OnboardingResult> {
    const current = await load(userId);
    if (!current) return fail("not_found");
    if (current.onboardingStage === "done") return done("done");
    if (current.onboardingStage !== "focus") return fail("identity_required");
    await getDb().update(profile).set({ onboardingStage: "done", updatedAt: new Date() }).where(eq(profile.userId, userId));
    return done("done");
}
