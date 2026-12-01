import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { profile } from "@/db/schema";

export type ProfileRow = typeof profile.$inferSelect;

/** Random placeholder handle until the user picks one in onboarding: "u" + 8 chars of [a-z0-9]. */
function generateHandle() {
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    const bytes = randomBytes(8);
    return `u${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("")}`;
}

/**
 * Returns the user's profile, creating it on first use. Idempotent and race-safe: a concurrent insert or a
 * handle collision just retries, so callers (auth hook, session lookup) can both call it.
 */
export async function ensureProfile(userId: string, name: string): Promise<ProfileRow> {
    const db = getDb();

    for (let attempt = 0; attempt < 5; attempt++) {
        const [existing] = await db.select().from(profile).where(eq(profile.userId, userId)).limit(1);
        if (existing) return existing;

        await db
            .insert(profile)
            .values({ userId, handle: generateHandle(), displayName: name.trim() || "Versatile" })
            .onConflictDoNothing();
    }
    throw new Error("Could not create a profile");
}
