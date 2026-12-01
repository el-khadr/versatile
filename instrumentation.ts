/** Runs once when the server boots (Node runtime only). */
export async function register() {
    if (process.env.NEXT_RUNTIME !== "nodejs") return;

    const { env } = await import("@/lib/env");
    // Embedded Postgres always migrates itself; a real database only when AUTO_MIGRATE=true
    // (otherwise run `npm run db:migrate` as a deploy step).
    if (!env().DATABASE_URL || env().AUTO_MIGRATE) {
        const { runMigrations } = await import("@/db/migrate");
        await runMigrations();
    }
}
