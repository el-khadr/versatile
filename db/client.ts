import { mkdirSync } from "node:fs";
import path from "node:path";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const globalForDb = globalThis as unknown as { __versatileDb?: Db };

/**
 * One database handle per process (kept on globalThis so dev hot reloads do not open new pools).
 * - DATABASE_URL set: node-postgres pool (Neon, Supabase, RDS, local Postgres...).
 * - Otherwise, development only: embedded Postgres (PGlite) persisted in PGLITE_DIR, no install needed
 *   ("memory://" keeps it in memory: used by the tests, which are much faster that way on slow disks).
 * The optional packages are required lazily so production never loads PGlite.
 */
export function getDb(): Db {
    if (globalForDb.__versatileDb) return globalForDb.__versatileDb;
    const config = env();

    let db: Db;
    if (config.DATABASE_URL) {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { Pool } = require("pg") as typeof import("pg");
        const pool = new Pool({ connectionString: config.DATABASE_URL, max: 10 });
        db = drizzlePg(pool, { schema }) as unknown as Db;
    } else {
        if (config.NODE_ENV === "production") throw new Error("DATABASE_URL is required in production");
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
        if (!config.PGLITE_DIR.startsWith("memory://")) mkdirSync(path.dirname(path.resolve(config.PGLITE_DIR)), { recursive: true });
        const client = new PGlite(config.PGLITE_DIR);
        db = drizzlePglite(client, { schema }) as unknown as Db;
    }

    globalForDb.__versatileDb = db;
    return db;
}

export { schema };
