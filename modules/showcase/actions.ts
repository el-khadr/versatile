"use server";

import { updateTag } from "next/cache";
import { getStorage } from "@/lib/storage";
import { getCurrentUser } from "@/modules/identity/current-user";
import { deleteCard, saveCard, type PublishActor, type PublishError, type ProofInput } from "./publish";

type Failure = { ok: false; error: PublishError | "unauthenticated" };

async function actor() {
    const user = await getCurrentUser();
    if (!user) return null;
    const publisher: PublishActor = { ...user, skills: [...(user.skill ? [user.skill] : []), ...user.secondarySkills] };
    return { user, publisher };
}

export async function saveCardAction(input: {
    cardId?: string;
    status: "draft" | "published";
    headline: string;
    skill: string;
    openToCoffee: boolean;
    proofs: { proofId?: string; uploadId?: string; alt?: string }[];
}) {
    const who = await actor();
    if (!who) return { ok: false, error: "unauthenticated" } satisfies Failure;
    const result = await saveCard(who.publisher, input as typeof input & { proofs: ProofInput[] }, { storage: getStorage() });
    if (result.ok) updateTag(`profile:${who.user.handle}`);
    return result;
}

export async function deleteCardAction(cardId: string) {
    const who = await actor();
    if (!who) return { ok: false, error: "unauthenticated" } satisfies Failure;
    const result = await deleteCard(who.publisher, cardId, { storage: getStorage() });
    if (result.ok) updateTag(`profile:${who.user.handle}`);
    return result;
}
