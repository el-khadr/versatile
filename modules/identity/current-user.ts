import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/server";
import { ensureProfile } from "./profile";
import type { CurrentUser } from "./schema";

/**
 * The signed-in user, verified against the database on every request (the proxy only checks that a cookie
 * exists). Deduplicated per request with React cache(). Null when signed out.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
    // Read the request first: during prerendering this suspends before any secret or database is touched.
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
    };
});

/** For protected pages and actions: redirects to /signin when there is no valid session. */
export async function requireUser(): Promise<CurrentUser> {
    const user = await getCurrentUser();
    if (!user) redirect("/signin");
    return user;
}
