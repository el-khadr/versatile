"use client";

import { createAuthClient } from "better-auth/client";
import { emailOTPClient } from "better-auth/client/plugins";

/** Browser-side auth client (same origin: /api/auth). */
export const authClient = createAuthClient({
    plugins: [emailOTPClient()],
});

/** Shape of `error` in every authClient response. */
export type AuthError = { code?: string; status?: number; message?: string } | null | undefined;
