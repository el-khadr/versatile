import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { AUTH_COOKIE_PREFIX } from "@/lib/auth/cookie";

/**
 * Optimistic gate only: it checks that a session cookie exists, never that it is valid (no database here, and
 * protection in the proxy alone can be bypassed). Real verification happens in the data layer:
 * modules/identity/current-user.ts (requireUser) in layouts, pages and actions.
 * It never redirects signed-in visitors away from /signin, so a stale cookie cannot cause a redirect loop.
 */
export function proxy(request: NextRequest) {
    if (!getSessionCookie(request, { cookiePrefix: AUTH_COOKIE_PREFIX })) {
        const url = request.nextUrl.clone();
        url.pathname = "/signin";
        url.search = "";
        return NextResponse.redirect(url);
    }
    return NextResponse.next();
}

// Add each signed-in route here as it is built.
export const config = { matcher: ["/explore/:path*", "/onboarding/:path*", "/search/:path*"] };
