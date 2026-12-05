import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { BADGE_STATUSES, BADGE_TYPES } from "../../modules/badges/types";
import { user } from "./auth";
import { oneOf } from "./checks";

/**
 * A badge held by a user. Badges are granted explicitly (script today, workflows later), never inferred.
 * `evidenceRef` points at whatever justifies the badge (a verification record, a contract, a contribution).
 */
export const badge = pgTable(
    "badge",
    {
        id: text("id").primaryKey(),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        type: text("type").notNull(),
        status: text("status").notNull().default("active"),
        evidenceRef: text("evidence_ref"),
        grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow(),
        expiresAt: timestamp("expires_at", { withTimezone: true }),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        index("badge_user_status_idx").on(table.userId, table.status),
        uniqueIndex("badge_one_active_per_type_idx")
            .on(table.userId, table.type)
            .where(sql`${table.status} = 'active'`),
        check("badge_type_check", oneOf(table.type, BADGE_TYPES)),
        check("badge_status_check", oneOf(table.status, BADGE_STATUSES)),
    ],
);
