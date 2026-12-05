import type { Role } from "@/modules/showcase/schema";

export const LIKE_DAILY_LIMIT = 100;
export const COFFEE_DAILY_LIMIT = 5;

export type Actor = { id: string; accountType: Role; emailVerified: boolean };
export type CardTarget = { id: string; ownerId: string; openToCoffee: boolean };
export type Denial = "unverified" | "own_card" | "role" | "closed";

export function likeDenial(actor: Actor, card: CardTarget): Denial | null {
    if (!actor.emailVerified) return "unverified";
    if (actor.id === card.ownerId) return "own_card";
    if (actor.accountType === "business") return "role";
    return null;
}

export function coffeeDenial(actor: Actor, card: CardTarget): Denial | null {
    if (!actor.emailVerified) return "unverified";
    if (actor.id === card.ownerId) return "own_card";
    if (actor.accountType !== "business") return "role";
    if (!card.openToCoffee) return "closed";
    return null;
}

/** What the UI shows. Visibility follows the account type; the server enforces the same rules on every write. */
export function visibleActions(accountType: Role, isOwnCard: boolean) {
    return {
        like: !isOwnCard && accountType !== "business",
        coffee: !isOwnCard && accountType === "business",
        delete: isOwnCard,
    };
}
