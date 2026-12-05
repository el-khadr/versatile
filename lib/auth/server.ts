import { after } from "next/server";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";
import { getDb, schema } from "@/db/client";
import { AUTH_COOKIE_PREFIX } from "@/lib/auth/cookie";
import { env } from "@/lib/env";
import { sendExistingAccountEmail, sendOtpEmail } from "@/lib/email";
import { ensureProfile } from "@/modules/identity/profile";


/**
 * Do not make the HTTP response wait for the email provider (it would leak whether an address exists through
 * timing). `after()` keeps the serverless function alive until the task finishes.
 */
function inBackground(task: Promise<void>, label: string) {
    const guarded = task.catch((error) => console.error(`[auth] ${label} failed`, error));
    try {
        after(() => guarded);
    } catch {
        // outside a request scope (scripts/tests): the promise is already running
    }
}

function createAuth() {
    const config = env();
    const isProd = config.NODE_ENV === "production";

    return betterAuth({
        appName: "Versatile",
        // Required in production (validated in env()); in development it is inferred from the request.
        baseURL: config.BETTER_AUTH_URL,
        // Development without BETTER_AUTH_URL: the base URL is inferred from the first request, which can be a page render
        // without an origin, and the sign-up email would then be rejected as "Invalid origin". Trust localhost on any port.
        trustedOrigins: isProd || config.BETTER_AUTH_URL ? undefined : ["http://localhost:*", "http://127.0.0.1:*", "http://[::1]:*"],
        secret: config.BETTER_AUTH_SECRET,
        database: drizzleAdapter(getDb(), { provider: "pg", schema }),

        emailAndPassword: {
            enabled: true,
            minPasswordLength: 8,
            maxPasswordLength: 128,
            // No session until the email is confirmed (prevents squatting someone else's address).
            requireEmailVerification: true,
            revokeSessionsOnPasswordReset: true,
            // Joining with an existing address looks identical on screen; the owner is told by email.
            onExistingUserSignUp: async ({ user }) => {
                inBackground(sendExistingAccountEmail({ to: user.email }), "existing-account email");
            },
        },

        emailVerification: { autoSignInAfterVerification: true },

        session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },

        advanced: {
            cookiePrefix: AUTH_COOKIE_PREFIX,
            useSecureCookies: isProd,
        },

        rateLimit: {
            enabled: true,
            storage: "database",
            window: 60,
            max: 100,
            customRules: {
                // Per IP, and mobile carriers share one IP between many people, so keep this generous; per-account throttling is M6.
                "/sign-in/email": { window: 60, max: 10 },
                "/sign-up/email": { window: 3600, max: 10 },
                "/email-otp/send-verification-otp": { window: 60, max: 3 },
                "/email-otp/request-password-reset": { window: 60, max: 3 },
                "/email-otp/check-verification-otp": { window: 60, max: 10 },
                "/email-otp/verify-email": { window: 60, max: 10 },
                "/email-otp/reset-password": { window: 60, max: 10 },
            },
        },

        databaseHooks: {
            user: {
                create: {
                    after: async (created) => {
                        await ensureProfile(created.id, created.name);
                    },
                },
            },
        },

        plugins: [
            emailOTP({
                otpLength: 6,
                expiresIn: 600,
                allowedAttempts: 5,
                storeOTP: "hashed",
                // Confirm the email with a code (same UX as password recovery) instead of a link.
                overrideDefaultEmailVerification: true,
                sendVerificationOnSignUp: true,
                sendVerificationOTP: async ({ email, otp, type }) => {
                    inBackground(sendOtpEmail({ to: email, otp, type }), `${type} email`);
                },
            }),
            nextCookies(), // must stay last
        ],
    });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { __versatileAuth?: Auth };

/** Lazily created so importing this module (e.g. during `next build`) never needs secrets or a database. */
export function getAuth(): Auth {
    globalForAuth.__versatileAuth ??= createAuth();
    return globalForAuth.__versatileAuth;
}
