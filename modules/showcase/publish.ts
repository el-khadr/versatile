import { randomUUID } from "node:crypto";
import { and, asc, count, eq, gte, inArray } from "drizzle-orm";
import { getDb } from "@/db/client";
import { proof, showcaseCard, upload } from "@/db/schema";
import { thumbKeyOf } from "@/lib/media";
import type { ObjectStorage } from "@/lib/storage/types";
import { publishDenial, type Publisher } from "@/modules/uploads/policy";
import { ALT_MAX, CARDS_PER_DAY, HEADLINE_MAX, MAX_CARDS, MAX_DRAFTS, MAX_PROOFS } from "./limits";
import type { CARD_STATUSES } from "./types";

export { ALT_MAX, CARDS_PER_DAY, HEADLINE_MAX, MAX_CARDS, MAX_DRAFTS, MAX_PROOFS } from "./limits";

export type CardStatus = (typeof CARD_STATUSES)[number];
export type PublishActor = Publisher & { skills: string[] };
export type PublishError =
    | NonNullable<ReturnType<typeof publishDenial>>
    | "headline_invalid"
    | "skill_invalid"
    | "status_invalid"
    | "proofs_invalid"
    | "alt_invalid"
    | "upload_not_ready"
    | "rate_limited"
    | "limit_reached"
    | "drafts_limit"
    | "not_found";
export type PublishResult<T = object> = ({ ok: true } & T) | { ok: false; error: PublishError };
export type Deps = { storage: ObjectStorage; now?: () => Date };

/** One image on a card: an existing proof (kept, with a new description) or a finished upload (added). */
export type ProofInput = { proofId?: unknown; uploadId?: unknown; alt?: unknown };
export type SaveCardInput = {
    /** Omit to create a card; give the id of your card to change it. */
    cardId?: unknown;
    status: unknown;
    headline: unknown;
    skill: unknown;
    openToCoffee?: unknown;
    proofs: unknown;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const fail = (error: PublishError): { ok: false; error: PublishError } => ({ ok: false, error });

function collapse(raw: unknown): string | null {
    if (typeof raw !== "string") return null;
    const value = raw.trim().replace(/\s+/g, " ");
    return /\p{C}/u.test(value) ? null : value;
}

function headlineOf(raw: unknown, status: CardStatus): string | null {
    const value = collapse(raw);
    if (value === null || value.length > HEADLINE_MAX) return null;
    return status === "draft" || value.length >= 1 ? value : null;
}

function altOf(raw: unknown): string | null {
    if (raw === undefined || raw === null) return "";
    const value = collapse(raw);
    return value !== null && value.length <= ALT_MAX ? value : null;
}

async function removeStoredImages(deps: Deps, assetKeys: string[]) {
    if (assetKeys.length === 0) return;
    await getDb().delete(upload).where(inArray(upload.assetKey, assetKeys));
    await deps.storage.delete(assetKeys.flatMap((key) => [key, thumbKeyOf(key)])).catch(() => {});
}

type Entry = { proofId?: string; uploadId?: string; alt: string };

function parseProofs(raw: unknown, status: CardStatus): { entries: Entry[] } | { error: PublishError } {
    if (!Array.isArray(raw) || raw.length > MAX_PROOFS || (status === "published" && raw.length < 1)) return { error: "proofs_invalid" };
    const entries: Entry[] = [];
    for (const item of raw as ProofInput[]) {
        if (!item || typeof item !== "object") return { error: "proofs_invalid" };
        const hasProof = typeof item.proofId === "string";
        const hasUpload = typeof item.uploadId === "string";
        if (hasProof === hasUpload) return { error: "proofs_invalid" };
        const alt = altOf(item.alt);
        if (alt === null) return { error: "alt_invalid" };
        entries.push({ proofId: hasProof ? (item.proofId as string) : undefined, uploadId: hasUpload ? (item.uploadId as string) : undefined, alt });
    }
    const ids = entries.map((entry) => entry.proofId ?? entry.uploadId);
    if (new Set(ids).size !== ids.length) return { error: "proofs_invalid" };
    return { entries };
}

/**
 * Creates a card or changes one of your own, as a draft or published. The proofs list is the final state of the card, in order: existing
 * images keep their identity (and get the description you give), uploads are added, anything left out is removed with its stored files.
 * A published card can not go back to a draft, and keeps at least one image.
 */
export async function saveCard(actor: PublishActor, input: SaveCardInput, deps: Deps): Promise<PublishResult<{ cardId: string; status: CardStatus }>> {
    const denial = publishDenial(actor);
    if (denial) return fail(denial);

    if (input.status !== "draft" && input.status !== "published") return fail("status_invalid");
    const status: CardStatus = input.status;
    const headline = headlineOf(input.headline, status);
    if (headline === null) return fail("headline_invalid");
    if (typeof input.skill !== "string" || !actor.skills.includes(input.skill)) return fail("skill_invalid");
    const skill = input.skill;
    const openToCoffee = input.openToCoffee === undefined ? true : input.openToCoffee;
    if (typeof openToCoffee !== "boolean") return fail("proofs_invalid");
    const parsed = parseProofs(input.proofs, status);
    if ("error" in parsed) return fail(parsed.error);
    const { entries } = parsed;

    const db = getDb();
    const now = deps.now?.() ?? new Date();

    let existing: typeof showcaseCard.$inferSelect | null = null;
    if (input.cardId !== undefined) {
        if (typeof input.cardId !== "string") return fail("not_found");
        const [row] = await db
            .select()
            .from(showcaseCard)
            .where(and(eq(showcaseCard.id, input.cardId), eq(showcaseCard.ownerId, actor.id)))
            .limit(1);
        if (!row) return fail("not_found");
        if (row.status === "published" && status === "draft") return fail("status_invalid");
        existing = row;
    }

    const publishing = status === "published" && existing?.status !== "published";
    if (publishing) {
        const [recent] = await db
            .select({ total: count() })
            .from(showcaseCard)
            .where(and(eq(showcaseCard.ownerId, actor.id), eq(showcaseCard.status, "published"), gte(showcaseCard.createdAt, new Date(now.getTime() - DAY_MS))));
        if ((recent?.total ?? 0) >= CARDS_PER_DAY) return fail("rate_limited");
    }
    if (!existing) {
        const [all] = await db.select({ total: count() }).from(showcaseCard).where(eq(showcaseCard.ownerId, actor.id));
        if ((all?.total ?? 0) >= MAX_CARDS) return fail("limit_reached");
        if (status === "draft") {
            const [drafts] = await db
                .select({ total: count() })
                .from(showcaseCard)
                .where(and(eq(showcaseCard.ownerId, actor.id), eq(showcaseCard.status, "draft")));
            if ((drafts?.total ?? 0) >= MAX_DRAFTS) return fail("drafts_limit");
        }
    }

    const kept = existing ? await db.select().from(proof).where(eq(proof.cardId, existing.id)).orderBy(asc(proof.position)) : [];
    const keptById = new Map(kept.map((row) => [row.id, row]));
    if (entries.some((entry) => entry.proofId && !keptById.has(entry.proofId))) return fail("proofs_invalid");

    const uploadIds = entries.flatMap((entry) => (entry.uploadId ? [entry.uploadId] : []));
    const ready = uploadIds.length
        ? await db.select().from(upload).where(and(eq(upload.userId, actor.id), eq(upload.status, "ready"), inArray(upload.id, uploadIds)))
        : [];
    const readyById = new Map(ready.map((row) => [row.id, row]));
    if (uploadIds.some((id) => !readyById.get(id)?.assetKey)) return fail("upload_not_ready");

    const cardId = existing?.id ?? randomUUID();
    const removed = kept.filter((row) => !entries.some((entry) => entry.proofId === row.id));

    await db.transaction(async (tx) => {
        if (existing) {
            await tx
                .update(showcaseCard)
                .set({ headline, skill, openToCoffee, status, updatedAt: now, ...(publishing ? { createdAt: now } : {}) })
                .where(eq(showcaseCard.id, cardId));
            await tx.delete(proof).where(eq(proof.cardId, cardId));
        } else {
            await tx.insert(showcaseCard).values({ id: cardId, ownerId: actor.id, skill, headline, status, openToCoffee, createdAt: now, updatedAt: now });
        }
        if (entries.length) {
            await tx.insert(proof).values(
                entries.map((entry, position) => {
                    const old = entry.proofId ? keptById.get(entry.proofId) : undefined;
                    if (old) return { id: old.id, cardId, position, kind: "image", assetKey: old.assetKey, alt: entry.alt, width: old.width, height: old.height, createdAt: old.createdAt };
                    const file = readyById.get(entry.uploadId!)!;
                    return { id: randomUUID(), cardId, position, kind: "image", assetKey: file.assetKey!, alt: entry.alt, width: file.width!, height: file.height!, createdAt: now };
                }),
            );
        }
        if (uploadIds.length) await tx.update(upload).set({ status: "attached", updatedAt: now }).where(inArray(upload.id, uploadIds));
    });

    await removeStoredImages(deps, removed.map((row) => row.assetKey));
    return { ok: true, cardId, status };
}

/** Deletes a card (draft or published), its proofs and their stored images. Only the author can. */
export async function deleteCard(actor: PublishActor, cardId: unknown, deps: Deps): Promise<PublishResult> {
    if (typeof cardId !== "string") return fail("not_found");
    const db = getDb();
    const [card] = await db
        .select()
        .from(showcaseCard)
        .where(and(eq(showcaseCard.id, cardId), eq(showcaseCard.ownerId, actor.id)))
        .limit(1);
    if (!card) return fail("not_found");
    const keys = (await db.select({ key: proof.assetKey }).from(proof).where(eq(proof.cardId, card.id))).map((row) => row.key);
    await db.delete(showcaseCard).where(eq(showcaseCard.id, card.id));
    await removeStoredImages(deps, keys);
    return { ok: true };
}
