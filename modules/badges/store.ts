import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db/client";
import { badge } from "@/db/schema";
import type { BadgeType } from "./schema";
import { pickTopBadge } from "./select";

export async function topBadgeFor(userId: string): Promise<BadgeType | null> {
    const rows = await getDb()
        .select({ type: badge.type, status: badge.status, expiresAt: badge.expiresAt })
        .from(badge)
        .where(and(eq(badge.userId, userId), eq(badge.status, "active")));
    return pickTopBadge(rows);
}

/** The badge to show for each of several users (one query), keyed by user id. */
export async function topBadgesFor(userIds: string[]): Promise<Map<string, BadgeType>> {
    const result = new Map<string, BadgeType>();
    if (userIds.length === 0) return result;
    const rows = await getDb()
        .select({ userId: badge.userId, type: badge.type, status: badge.status, expiresAt: badge.expiresAt })
        .from(badge)
        .where(and(inArray(badge.userId, userIds), eq(badge.status, "active")));
    for (const userId of new Set(rows.map((row) => row.userId))) {
        const top = pickTopBadge(rows.filter((row) => row.userId === userId));
        if (top) result.set(userId, top);
    }
    return result;
}

/** Grants a badge unless an active one of the same type exists. Returns whether a new badge was created. */
export async function grantBadge(userId: string, type: BadgeType, evidenceRef: string | null = null): Promise<boolean> {
    const rows = await getDb()
        .insert(badge)
        .values({ id: randomUUID(), userId, type, evidenceRef })
        .onConflictDoNothing()
        .returning({ id: badge.id });
    return rows.length > 0;
}

/** Revokes the active badge of this type. Returns whether one was revoked. */
export async function revokeBadge(userId: string, type: BadgeType): Promise<boolean> {
    const rows = await getDb()
        .update(badge)
        .set({ status: "revoked", updatedAt: new Date() })
        .where(and(eq(badge.userId, userId), eq(badge.type, type), eq(badge.status, "active")))
        .returning({ id: badge.id });
    return rows.length > 0;
}
