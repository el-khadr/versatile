import { cardIdSchema } from "@/modules/showcase/schema";
import type { ShowcaseRepository } from "@/modules/showcase/repository";
import {
    COFFEE_DAILY_LIMIT,
    LIKE_DAILY_LIMIT,
    coffeeDenial,
    likeDenial,
    type Actor,
    type CardTarget,
    type Denial,
} from "./policy";
import * as store from "./store";

export type EngagementError = Denial | "not_found" | "rate_limited" | "invalid";
export type EngagementResult = { ok: true } | { ok: false; error: EngagementError };

type Deps = { cards: Pick<ShowcaseRepository, "getById">; now?: () => Date };

const DAY_MS = 24 * 60 * 60 * 1000;

async function findTarget(cards: Deps["cards"], cardId: string): Promise<CardTarget | null> {
    const parsed = cardIdSchema.safeParse(cardId);
    if (!parsed.success) return null;
    const card = await cards.getById(parsed.data);
    if (!card) return null;
    return { id: card.id, ownerId: card.owner.id, openToCoffee: card.openToCoffee };
}

export async function setLike(actor: Actor, cardId: string, liked: boolean, deps: Deps): Promise<EngagementResult> {
    const target = await findTarget(deps.cards, cardId);
    if (!target) return { ok: false, error: "not_found" };

    if (!liked) {
        await store.deleteLike(actor.id, target.id);
        return { ok: true };
    }

    const denial = likeDenial(actor, target);
    if (denial) return { ok: false, error: denial };

    const now = deps.now?.() ?? new Date();
    if ((await store.likesSince(actor.id, new Date(now.getTime() - DAY_MS))) >= LIKE_DAILY_LIMIT) {
        return { ok: false, error: "rate_limited" };
    }
    await store.insertLike(actor.id, target.id, now);
    return { ok: true };
}

export async function sendCoffeeInvitation(actor: Actor, cardId: string, deps: Deps): Promise<EngagementResult> {
    const target = await findTarget(deps.cards, cardId);
    if (!target) return { ok: false, error: "not_found" };

    const denial = coffeeDenial(actor, target);
    if (denial) return { ok: false, error: denial };

    const now = deps.now?.() ?? new Date();
    if ((await store.invitationsSince(actor.id, new Date(now.getTime() - DAY_MS))) >= COFFEE_DAILY_LIMIT) {
        return { ok: false, error: "rate_limited" };
    }
    await store.insertInvitation(actor.id, target.id, now);
    return { ok: true };
}
