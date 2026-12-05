import { eq } from "drizzle-orm";
import { ACCOUNT_TYPES, profile, user } from "../db/schema";
import { getDb } from "../db/client";
import { runMigrations } from "../db/migrate";

const [email, type] = process.argv.slice(2);

async function main() {
    if (!email || !ACCOUNT_TYPES.includes(type as (typeof ACCOUNT_TYPES)[number])) {
        throw new Error(`Usage: npm run db:set-type -- <email> <${ACCOUNT_TYPES.join("|")}>`);
    }
    await runMigrations();
    const db = getDb();
    const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, email.toLowerCase())).limit(1);
    if (!row) throw new Error(`No user with email ${email}`);
    await db.update(profile).set({ accountType: type, updatedAt: new Date() }).where(eq(profile.userId, row.id));
    console.log(`${email} is now ${type}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
