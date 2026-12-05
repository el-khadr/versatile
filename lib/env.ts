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
    /** Where showcase content is read from. Default: "both" in development (database + sample posts), "db" in production. */
    DATA_SOURCE: z.enum(["mock", "db", "both"]).optional(),
    /** Cloudflare R2 (S3-compatible object storage). When missing in development, files go to STORAGE_DIR on disk. */
    R2_ACCOUNT_ID: z.string().min(1).optional(),
    R2_ACCESS_KEY_ID: z.string().min(1).optional(),
    R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    R2_BUCKET: z.string().min(1).optional(),
    /** Public base URL of the bucket behind the CDN (custom domain), e.g. https://media.versatile.example. Read at build time too. */
    NEXT_PUBLIC_MEDIA_BASE_URL: z.url().optional(),
    STORAGE_DIR: z.string().default(".data/storage"),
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
            !parsed.R2_ACCOUNT_ID && "R2_ACCOUNT_ID",
            !parsed.R2_ACCESS_KEY_ID && "R2_ACCESS_KEY_ID",
            !parsed.R2_SECRET_ACCESS_KEY && "R2_SECRET_ACCESS_KEY",
            !parsed.R2_BUCKET && "R2_BUCKET",
            !parsed.NEXT_PUBLIC_MEDIA_BASE_URL && "NEXT_PUBLIC_MEDIA_BASE_URL",
        ].filter(Boolean);
        if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
    }

    cached = parsed;
    return parsed;
}
