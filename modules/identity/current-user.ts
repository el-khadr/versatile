import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { topBadgeFor } from "@/modules/badges/store";
import { organizationRoleSchema, stageSchema } from "@/modules/onboarding/schema";
import { skillSlugSchema } from "@/modules/skills/catalog";
import { roleSchema } from "@/modules/showcase/schema";
import { ensureProfile } from "./profile";
import type { CurrentUser } from "./schema";

/**
 * The signed-in user, verified against the database on every request (the proxy only checks that a cookie
 * exists). Deduplicated per request with React cache(). Null when signed out.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
    // Read the request first: during prerendering this suspends before any secret or database is touched.
    // connection() also covers the development-only validation renders, which supply request headers.
    await connection();
    const requestHeaders = await headers();
    const session = await getAuth().api.getSession({ headers: requestHeaders });
    if (!session) return null;

    const profile = await ensureProfile(session.user.id, session.user.name);
    return {
        id: session.user.id,
        displayName: profile.displayName,
        handle: profile.handle,
        avatarKey: profile.avatarKey,
        phone: null,
        email: session.user.email,
        emailVerified: session.user.emailVerified === true,
        accountType: roleSchema.catch("viewer").parse(profile.accountType),
        badge: await topBadgeFor(session.user.id),
        skill: skillSlugSchema.nullable().catch(null).parse(profile.skill),
        secondarySkills: skillSlugSchema.array().catch([]).parse(profile.secondarySkills),
        organization: profile.organization,
        organizationRole: organizationRoleSchema.nullable().catch(null).parse(profile.organizationRole),
        onboardingStage: stageSchema.catch("type").parse(profile.onboardingStage),
    };
});

/** For protected pages and actions: redirects to /signin when there is no valid session. */
export async function requireUser(): Promise<CurrentUser> {
    const user = await getCurrentUser();
    if (!user) redirect("/signin");
    return user;
}
