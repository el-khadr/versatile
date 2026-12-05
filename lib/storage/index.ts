import { env } from "@/lib/env";
import { createLocalStorage } from "./local";
import { createR2Storage } from "./r2";
import type { ObjectStorage } from "./types";

let cached: (ObjectStorage & { kind: "r2" | "local" }) | undefined;

/** Cloudflare R2 when configured; otherwise (development only) the local disk. */
export function getStorage(): ObjectStorage & { kind: "r2" | "local" } {
    if (cached) return cached;
    const config = env();
    if (config.R2_ACCOUNT_ID && config.R2_ACCESS_KEY_ID && config.R2_SECRET_ACCESS_KEY && config.R2_BUCKET) {
        cached = {
            kind: "r2",
            ...createR2Storage({
                accountId: config.R2_ACCOUNT_ID,
                accessKeyId: config.R2_ACCESS_KEY_ID,
                secretAccessKey: config.R2_SECRET_ACCESS_KEY,
                bucket: config.R2_BUCKET,
            }),
        };
    } else {
        if (config.NODE_ENV === "production") throw new Error("Object storage is not configured (R2_* variables)");
        cached = { kind: "local", ...createLocalStorage() };
    }
    return cached;
}
