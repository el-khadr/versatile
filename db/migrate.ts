import path from "node:path";
import { env } from "@/lib/env";
import { getDb } from "./client";

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

/** Applies pending SQL migrations from ./drizzle to whichever database getDb() points at. */
export async function runMigrations() {
    const db = getDb();
    if (env().DATABASE_URL) {
        const { migrate } = await import("drizzle-orm/node-postgres/migrator");
        await migrate(db as never, { migrationsFolder: MIGRATIONS_FOLDER });
    } else {
        const { migrate } = await import("drizzle-orm/pglite/migrator");
        await migrate(db as never, { migrationsFolder: MIGRATIONS_FOLDER });
    }
}
