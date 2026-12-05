"use server";

import { getCurrentUser } from "@/modules/identity/current-user";
import { saveFocus, saveIdentity, saveType, skipOnboarding, type OnboardingResult } from "./service";

type ActionResult = OnboardingResult | { ok: false; error: "unauthenticated" };

const UNAUTHENTICATED = { ok: false, error: "unauthenticated" } as const;

export async function saveTypeAction(accountType: string): Promise<ActionResult> {
    const user = await getCurrentUser();
    if (!user) return UNAUTHENTICATED;
    return saveType(user.id, accountType);
}

export async function saveIdentityAction(displayName: string, handle: string): Promise<ActionResult> {
    const user = await getCurrentUser();
    if (!user) return UNAUTHENTICATED;
    return saveIdentity(user.id, { displayName, handle });
}

export async function saveFocusAction(input: {
    skill?: string;
    secondarySkills?: string[];
    organization?: string;
    organizationRole?: string;
}): Promise<ActionResult> {
    const user = await getCurrentUser();
    if (!user) return UNAUTHENTICATED;
    return saveFocus(user.id, {
        skill: input?.skill,
        secondarySkills: input?.secondarySkills,
        organization: input?.organization,
        organizationRole: input?.organizationRole,
    });
}

export async function skipOnboardingAction(): Promise<ActionResult> {
    const user = await getCurrentUser();
    if (!user) return UNAUTHENTICATED;
    return skipOnboarding(user.id);
}
