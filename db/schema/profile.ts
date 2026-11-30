import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

/** Public identity of a user (what the platform shows), separate from Better Auth's private tables. */
export const profile = pgTable("profile", {
    userId: text("user_id")
        .primaryKey()
        .references(() => user.id, { onDelete: "cascade" }),
    /** Unique, lowercase, a-z 0-9 underscore, 3-30 chars (see handleSchema). Generated until onboarding. */
    handle: text("handle").notNull().unique(),
    displayName: text("display_name").notNull(),
    avatarKey: text("avatar_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
