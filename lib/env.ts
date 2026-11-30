import { z } from "zod";

const schema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    /** 32+ random characters. Required in production. `openssl rand -base64 32` */
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    /** Public origin of the app, e.g. https://versatile.example. Defaults to localhost in development. */
    BETTER_AUTH_URL: z.url().optional(),
    /** Postgres connection string. When missing (development only) an embedded Postgres (PGlite) is used. */
    DATABASE_URL: z.string().min(1).optional(),
    PGLITE_DIR: z.string().default(".data/pglite"),
    /** Run pending migrations when the server boots (always on for PGlite). */
    AUTO_MIGRATE: z.stringbool().default(false),
    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().default("Versatile <no-reply@localhost>"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated environment. Read lazily (at request time) so `next build` does not need secrets. */
export function env(): Env {
    if (cached) return cached;
    const parsed = schema.parse(process.env);

    if (parsed.NODE_ENV === "production") {
        const missing = [
            !parsed.BETTER_AUTH_SECRET && "BETTER_AUTH_SECRET",
            !parsed.BETTER_AUTH_URL && "BETTER_AUTH_URL",
            !parsed.DATABASE_URL && "DATABASE_URL",
            !parsed.RESEND_API_KEY && "RESEND_API_KEY",
        ].filter(Boolean);
        if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
    }

    cached = parsed;
    return parsed;
}
