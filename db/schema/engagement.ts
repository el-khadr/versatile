import { index, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth";

/** A like: one per (user, card). The count is never shown publicly. */
export const cardLike = pgTable(
    "card_like",
    {
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        cardId: text("card_id").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        primaryKey({ columns: [table.userId, table.cardId] }),
        index("card_like_user_created_idx").on(table.userId, table.createdAt),
    ],
);

/** A free coffee invitation from a business account to a card's owner (paid coffee is deferred). */
export const coffeeInvitation = pgTable(
    "coffee_invitation",
    {
        id: text("id").primaryKey(),
        senderId: text("sender_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        cardId: text("card_id").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        uniqueIndex("coffee_invitation_sender_card_idx").on(table.senderId, table.cardId),
        index("coffee_invitation_sender_created_idx").on(table.senderId, table.createdAt),
    ],
);
