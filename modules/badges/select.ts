import type { BadgeStatus, BadgeType } from "./schema";
import { BADGE_PRECEDENCE, VISIBLE_BADGE_TYPES } from "./types";

export type BadgeRecord = { type: string; status: string; expiresAt: Date | null };

const VISIBLE = new Set<string>(VISIBLE_BADGE_TYPES);

function isLive(record: BadgeRecord, now: Date) {
    const active: BadgeStatus = "active";
    return record.status === active && (record.expiresAt === null || record.expiresAt > now);
}

/** The single badge to show next to a name: the highest-precedence one that is active, unexpired and visible. */
export function pickTopBadge(records: BadgeRecord[], now: Date = new Date()): BadgeType | null {
    const held = new Set(records.filter((record) => isLive(record, now) && VISIBLE.has(record.type)).map((r) => r.type));
    return (BADGE_PRECEDENCE.find((type) => held.has(type)) as BadgeType | undefined) ?? null;
}
