import { randomUUID } from "node:crypto";
import { and, count, eq, gte, inArray } from "drizzle-orm";
import { getDb } from "@/db/client";
import { cardLike, coffeeInvitation } from "@/db/schema";

export async function likedCardIds(userId: string, cardIds: string[]): Promise<string[]> {
    if (cardIds.length === 0) return [];
    const rows = await getDb()
        .select({ cardId: cardLike.cardId })
        .from(cardLike)
        .where(and(eq(cardLike.userId, userId), inArray(cardLike.cardId, cardIds)));
    return rows.map((row) => row.cardId);
}

export async function invitedCardIds(userId: string, cardIds: string[]): Promise<string[]> {
    if (cardIds.length === 0) return [];
    const rows = await getDb()
        .select({ cardId: coffeeInvitation.cardId })
        .from(coffeeInvitation)
        .where(and(eq(coffeeInvitation.senderId, userId), inArray(coffeeInvitation.cardId, cardIds)));
    return rows.map((row) => row.cardId);
}

export async function likesSince(userId: string, since: Date): Promise<number> {
    const [row] = await getDb()
        .select({ total: count() })
        .from(cardLike)
        .where(and(eq(cardLike.userId, userId), gte(cardLike.createdAt, since)));
    return row?.total ?? 0;
}

export async function invitationsSince(userId: string, since: Date): Promise<number> {
    const [row] = await getDb()
        .select({ total: count() })
        .from(coffeeInvitation)
        .where(and(eq(coffeeInvitation.senderId, userId), gte(coffeeInvitation.createdAt, since)));
    return row?.total ?? 0;
}

export async function insertLike(userId: string, cardId: string, at: Date): Promise<boolean> {
    const rows = await getDb()
        .insert(cardLike)
        .values({ userId, cardId, createdAt: at })
        .onConflictDoNothing()
        .returning({ cardId: cardLike.cardId });
    return rows.length > 0;
}

export async function deleteLike(userId: string, cardId: string): Promise<void> {
    await getDb().delete(cardLike).where(and(eq(cardLike.userId, userId), eq(cardLike.cardId, cardId)));
}

export async function insertInvitation(senderId: string, cardId: string, at: Date): Promise<boolean> {
    const rows = await getDb()
        .insert(coffeeInvitation)
        .values({ id: randomUUID(), senderId, cardId, createdAt: at })
        .onConflictDoNothing()
        .returning({ id: coffeeInvitation.id });
    return rows.length > 0;
}
