import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { CARD_STATUSES } from "../../modules/showcase/types";
import { PROOF_KINDS, UPLOAD_STATUSES } from "../../modules/uploads/types";
import { SKILL_SLUGS } from "../../modules/skills/catalog";
import { user } from "./auth";
import { oneOf } from "./checks";

/**
 * A file a user sent to object storage. It starts "pending" (the browser is uploading to a presigned URL), becomes "ready" once the
 * server has validated and re-encoded it, and "attached" when a proof uses it. Unattached uploads are removed after a day.
 */
export const upload = pgTable(
    "upload",
    {
        id: text("id").primaryKey(),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        rawKey: text("raw_key").notNull().unique(),
        contentType: text("content_type").notNull(),
        size: integer("size").notNull(),
        status: text("status").notNull().default("pending"),
        assetKey: text("asset_key"),
        width: integer("width"),
        height: integer("height"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        index("upload_user_created_idx").on(table.userId, table.createdAt),
        index("upload_status_created_idx").on(table.status, table.createdAt),
        check("upload_status_check", oneOf(table.status, UPLOAD_STATUSES)),
    ],
);

/** A showcase card: one skill, a headline and its proofs. */
export const showcaseCard = pgTable(
    "showcase_card",
    {
        id: text("id").primaryKey(),
        ownerId: text("owner_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        skill: text("skill").notNull(),
        headline: text("headline").notNull(),
        /** A draft is visible only to its author and may be incomplete; publishing sets the creation time to "now". */
        status: text("status").notNull().default("published"),
        openToCoffee: boolean("open_to_coffee").notNull().default(true),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        index("showcase_card_created_idx").on(table.createdAt.desc(), table.id.desc()),
        index("showcase_card_owner_created_idx").on(table.ownerId, table.createdAt),
        index("showcase_card_status_created_idx").on(table.status, table.createdAt.desc()),
        check("showcase_card_status_check", oneOf(table.status, CARD_STATUSES)),
        check("showcase_card_skill_check", oneOf(table.skill, SKILL_SLUGS)),
        check(
            "showcase_card_headline_check",
            sql`(${table.status} = 'draft' and char_length(${table.headline}) <= 140) or char_length(${table.headline}) between 1 and 140`,
        ),
    ],
);

/** A proof on a card, in display order. Only images exist for now; other kinds arrive with their own columns. */
export const proof = pgTable(
    "proof",
    {
        id: text("id").primaryKey(),
        cardId: text("card_id")
            .notNull()
            .references(() => showcaseCard.id, { onDelete: "cascade" }),
        position: integer("position").notNull(),
        kind: text("kind").notNull().default("image"),
        assetKey: text("asset_key").notNull(),
        alt: text("alt").notNull().default(""),
        width: integer("width").notNull(),
        height: integer("height").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        uniqueIndex("proof_card_position_idx").on(table.cardId, table.position),
        check("proof_kind_check", oneOf(table.kind, PROOF_KINDS)),
        check("proof_position_check", sql`${table.position} between 0 and 5`),
        check("proof_alt_check", sql`char_length(${table.alt}) <= 200`),
    ],
);
