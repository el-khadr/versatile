import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { coffeeInvitation, profile, showcaseCard } from "@/db/schema";
import { topBadgesFor } from "@/modules/badges/store";
import type { BadgeType } from "@/modules/badges/schema";
import { organizationRoleSchema, type OrganizationRole } from "@/modules/onboarding/schema";
import { roleSchema, type Role } from "@/modules/showcase/schema";
import { skillSlugSchema, type SkillSlug } from "@/modules/skills/catalog";

export type PublicProfile = {
    userId: string;
    handle: string;
    displayName: string;
    avatarKey: string | null;
    accountType: Role;
    skill: SkillSlug | null;
    secondarySkills: SkillSlug[];
    organization: string | null;
    organizationRole: OrganizationRole | null;
    badge: BadgeType | null;
    memberSince: string;
};

export const SEARCH_MIN = 2;
export const SEARCH_MAX = 60;
export const SEARCH_LIMIT = 20;

type ProfileRow = typeof profile.$inferSelect;

function toPublic(row: ProfileRow, badge: BadgeType | null): PublicProfile {
    return {
        userId: row.userId,
        handle: row.handle,
        displayName: row.displayName,
        avatarKey: row.avatarKey,
        accountType: roleSchema.catch("viewer").parse(row.accountType),
        skill: skillSlugSchema.nullable().catch(null).parse(row.skill),
        secondarySkills: skillSlugSchema.array().catch([]).parse(row.secondarySkills),
        organization: row.organization,
        organizationRole: organizationRoleSchema.nullable().catch(null).parse(row.organizationRole),
        badge,
        memberSince: row.createdAt.toISOString(),
    };
}

/** The public face of an account. Only accounts that finished onboarding have one. */
export async function getPublicProfile(handle: string): Promise<PublicProfile | null> {
    const [row] = await getDb()
        .select()
        .from(profile)
        .where(and(eq(profile.handle, handle), eq(profile.onboardingStage, "done")))
        .limit(1);
    if (!row) return null;
    return toPublic(row, (await topBadgesFor([row.userId])).get(row.userId) ?? null);
}

/** Search text as typed: trimmed, single spaces, capped. Too short means "no query". */
export function normalizeQuery(raw: unknown): string {
    if (typeof raw !== "string") return "";
    const value = raw.trim().replace(/\s+/g, " ").slice(0, SEARCH_MAX);
    return value.length >= SEARCH_MIN ? value : "";
}

/** `%text%` for LIKE with the pattern characters of the text itself escaped. */
export function likePattern(text: string): string {
    return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/** Talent and business accounts that match a name, a handle or an organization, optionally within one field. */
export async function searchPeople(input: { query?: string; skill?: SkillSlug; limit?: number }): Promise<PublicProfile[]> {
    const query = normalizeQuery(input.query);
    if (!query && !input.skill) return [];
    const pattern = query ? likePattern(query) : null;

    const rows = await getDb()
        .select()
        .from(profile)
        .where(
            and(
                eq(profile.onboardingStage, "done"),
                inArray(profile.accountType, ["talent", "business"]),
                pattern ? or(ilike(profile.displayName, pattern), ilike(profile.handle, pattern), ilike(profile.organization, pattern)) : undefined,
                input.skill ? or(eq(profile.skill, input.skill), sql`${input.skill} = any(${profile.secondarySkills})`) : undefined,
            ),
        )
        .orderBy(asc(profile.displayName), asc(profile.handle))
        .limit(input.limit ?? SEARCH_LIMIT);
    const badges = await topBadgesFor(rows.map((row) => row.userId));
    return rows.map((row) => toPublic(row, badges.get(row.userId) ?? null));
}

export type ReceivedInvitation = {
    id: string;
    createdAt: string;
    cardId: string;
    cardHeadline: string;
    sender: { handle: string; displayName: string; organization: string | null; organizationRole: OrganizationRole | null; badge: BadgeType | null };
};

/** Coffee invitations sent to your cards, newest first. */
export async function listInvitationsFor(ownerId: string, limit = 50): Promise<ReceivedInvitation[]> {
    const rows = await getDb()
        .select({
            id: coffeeInvitation.id,
            createdAt: coffeeInvitation.createdAt,
            cardId: showcaseCard.id,
            cardHeadline: showcaseCard.headline,
            senderId: profile.userId,
            handle: profile.handle,
            displayName: profile.displayName,
            organization: profile.organization,
            organizationRole: profile.organizationRole,
        })
        .from(coffeeInvitation)
        .innerJoin(showcaseCard, eq(showcaseCard.id, coffeeInvitation.cardId))
        .innerJoin(profile, eq(profile.userId, coffeeInvitation.senderId))
        .where(eq(showcaseCard.ownerId, ownerId))
        .orderBy(desc(coffeeInvitation.createdAt))
        .limit(limit);
    const badges = await topBadgesFor([...new Set(rows.map((row) => row.senderId))]);
    return rows.map((row) => ({
        id: row.id,
        createdAt: row.createdAt.toISOString(),
        cardId: row.cardId,
        cardHeadline: row.cardHeadline,
        sender: {
            handle: row.handle,
            displayName: row.displayName,
            organization: row.organization,
            organizationRole: organizationRoleSchema.nullable().catch(null).parse(row.organizationRole),
            badge: badges.get(row.senderId) ?? null,
        },
    }));
}
