"use server";

import { getShowcaseRepository } from "@/lib/data";
import { getCurrentUser } from "@/modules/identity/current-user";
import { sendCoffeeInvitation, setLike, type EngagementResult } from "./service";

type ActionResult = EngagementResult | { ok: false; error: "unauthenticated" };

export async function setLikeAction(cardId: string, liked: boolean): Promise<ActionResult> {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "unauthenticated" };
    if (typeof liked !== "boolean") return { ok: false, error: "invalid" };
    return setLike(user, cardId, liked, { cards: getShowcaseRepository() });
}

export async function inviteCoffeeAction(cardId: string): Promise<ActionResult> {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "unauthenticated" };
    return sendCoffeeInvitation(user, cardId, { cards: getShowcaseRepository() });
}
