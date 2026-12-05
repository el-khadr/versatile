import { and, asc, desc, eq, ilike, inArray, lt, or } from "drizzle-orm";
import { getDb } from "@/db/client";
import { profile, proof, showcaseCard } from "@/db/schema";
import { topBadgesFor } from "@/modules/badges/store";
import type { CardPage, ShowcaseRepository } from "./repository";
import { likePattern } from "@/modules/profile/queries";
import { skillSlugSchema } from "@/modules/skills/catalog";
import { listCardsParamsSchema, publisherTypeSchema, type ShowcaseCard } from "./schema";

type CardRow = {
    card: typeof showcaseCard.$inferSelect;
    owner: Pick<typeof profile.$inferSelect, "userId" | "handle" | "displayName" | "avatarKey" | "accountType">;
};

async function hydrate(rows: CardRow[]): Promise<ShowcaseCard[]> {
    if (rows.length === 0) return [];
    const db = getDb();
    const proofs = await db
        .select()
        .from(proof)
        .where(inArray(proof.cardId, rows.map((row) => row.card.id)))
        .orderBy(asc(proof.cardId), asc(proof.position));
    const badges = await topBadgesFor([...new Set(rows.map((row) => row.owner.userId))]);

    return rows.map(({ card, owner }) => ({
        id: card.id,
        status: card.status === "draft" ? ("draft" as const) : ("published" as const),
        owner: {
            id: owner.userId,
            handle: owner.handle,
            accountType: publisherTypeSchema.catch("talent").parse(owner.accountType),
            badge: badges.get(owner.userId) ?? null,
            displayName: owner.displayName,
            avatarKey: owner.avatarKey,
        },
        skill: { slug: skillSlugSchema.parse(card.skill) },
        headline: card.headline,
        proofs: proofs
            .filter((item) => item.cardId === card.id)
            .map((item) => ({
                id: item.id,
                kind: "image" as const,
                assetKey: item.assetKey,
                alt: item.alt,
                width: item.width,
                height: item.height,
                createdAt: item.createdAt.toISOString(),
            })),
        openToCoffee: card.openToCoffee,
        updatedAt: card.updatedAt.toISOString(),
    }));
}

const COLUMNS = {
    card: showcaseCard,
    owner: {
        userId: profile.userId,
        handle: profile.handle,
        displayName: profile.displayName,
        avatarKey: profile.avatarKey,
        accountType: profile.accountType,
    },
};

function encodeCursor(card: { createdAt: Date; id: string }) {
    return Buffer.from(`${card.createdAt.toISOString()}|${card.id}`).toString("base64url");
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
    const [iso, id] = Buffer.from(cursor, "base64url").toString("utf-8").split("|");
    const createdAt = new Date(iso ?? "");
    return id && !Number.isNaN(createdAt.getTime()) ? { createdAt, id } : null;
}

/** Newest first, keyset-paginated by (created_at, id). */
export const dbShowcaseRepository: ShowcaseRepository = {
    async list(params = {}) {
        const { skill, limit, cursor, query } = listCardsParamsSchema.parse(params);
        const after = cursor ? decodeCursor(cursor) : null;
        const filters = [
            eq(showcaseCard.status, "published"),
            skill ? eq(showcaseCard.skill, skill) : undefined,
            query ? ilike(showcaseCard.headline, likePattern(query)) : undefined,
            after
                ? or(lt(showcaseCard.createdAt, after.createdAt), and(eq(showcaseCard.createdAt, after.createdAt), lt(showcaseCard.id, after.id)))
                : undefined,
        ].filter((filter) => filter !== undefined);

        const rows = await getDb()
            .select(COLUMNS)
            .from(showcaseCard)
            .innerJoin(profile, eq(profile.userId, showcaseCard.ownerId))
            .where(filters.length ? and(...filters) : undefined)
            .orderBy(desc(showcaseCard.createdAt), desc(showcaseCard.id))
            .limit(limit + 1);

        const page = rows.slice(0, limit);
        const result: CardPage = {
            items: await hydrate(page),
            nextCursor: rows.length > limit ? encodeCursor(page[page.length - 1].card) : null,
        };
        return result;
    },

    async getByHandle(handle, options = {}) {
        const rows = await getDb()
            .select(COLUMNS)
            .from(showcaseCard)
            .innerJoin(profile, eq(profile.userId, showcaseCard.ownerId))
            .where(options.includeDrafts ? eq(profile.handle, handle) : and(eq(profile.handle, handle), eq(showcaseCard.status, "published")))
            .orderBy(desc(showcaseCard.createdAt), desc(showcaseCard.id));
        return hydrate(rows);
    },

    async getById(id) {
        const rows = await getDb()
            .select(COLUMNS)
            .from(showcaseCard)
            .innerJoin(profile, eq(profile.userId, showcaseCard.ownerId))
            .where(and(eq(showcaseCard.id, id), eq(showcaseCard.status, "published")))
            .limit(1);
        return (await hydrate(rows))[0] ?? null;
    },
};
