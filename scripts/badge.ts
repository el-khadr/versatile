import { eq } from "drizzle-orm";
import { getDb } from "../db/client";
import { runMigrations } from "../db/migrate";
import { user } from "../db/schema";
import { BADGE_TYPES } from "../modules/badges/types";
import { grantBadge, revokeBadge } from "../modules/badges/store";
import type { BadgeType } from "../modules/badges/schema";

const [action, email, type, evidenceRef] = process.argv.slice(2);

async function main() {
    const usage = `Usage: npm run db:badge -- <grant|revoke> <email> <${BADGE_TYPES.join("|")}> [evidenceRef]`;
    if ((action !== "grant" && action !== "revoke") || !email || !BADGE_TYPES.includes(type as BadgeType)) {
        throw new Error(usage);
    }
    await runMigrations();
    const [row] = await getDb().select({ id: user.id }).from(user).where(eq(user.email, email.toLowerCase())).limit(1);
    if (!row) throw new Error(`No user with email ${email}`);

    if (action === "grant") {
        const created = await grantBadge(row.id, type as BadgeType, evidenceRef ?? "manual");
        console.log(created ? `Granted ${type} to ${email}` : `${email} already has an active ${type} badge`);
    } else {
        const revoked = await revokeBadge(row.id, type as BadgeType);
        console.log(revoked ? `Revoked ${type} from ${email}` : `${email} has no active ${type} badge`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
