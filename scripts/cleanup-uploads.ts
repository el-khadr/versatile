import { runMigrations } from "../db/migrate";
import { getStorage } from "../lib/storage";
import { cleanupOrphanUploads } from "../modules/uploads/service";

async function main() {
    await runMigrations();
    const removed = await cleanupOrphanUploads({ storage: getStorage() });
    console.log(`Removed ${removed} unattached upload(s).`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
