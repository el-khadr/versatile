import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";
import { createUploadToken } from "./token";
import { assertStorageKey, ObjectTooLargeError, type ObjectStorage } from "./types";

/** Development storage on disk. It mirrors the R2 flow (a signed upload URL, then public reads) so the same code paths run locally. */
export function createLocalStorage(root = path.resolve(/* turbopackIgnore: true */ process.cwd(), env().STORAGE_DIR)): ObjectStorage & { root: string } {
    function resolve(key: string) {
        assertStorageKey(key);
        const full = path.resolve(root, key);
        if (!full.startsWith(root + path.sep)) throw new Error("Invalid storage key");
        return full;
    }

    return {
        root,
        async presignUpload({ key, contentType, size, expiresInSec = 600 }) {
            assertStorageKey(key);
            const token = createUploadToken({ key, contentType, size, exp: Math.floor(Date.now() / 1000) + expiresInSec });
            return { url: `/api/storage/upload?token=${encodeURIComponent(token)}`, method: "PUT", headers: { "Content-Type": contentType } };
        },
        async head(key) {
            try {
                return { size: (await stat(resolve(key))).size };
            } catch {
                return null;
            }
        },
        async get(key, maxBytes) {
            const file = resolve(key);
            try {
                if ((await stat(file)).size > maxBytes) throw new ObjectTooLargeError(maxBytes);
                return await readFile(file);
            } catch (error) {
                if (error instanceof ObjectTooLargeError) throw error;
                return null;
            }
        },
        async put(key, body) {
            const file = resolve(key);
            await mkdir(path.dirname(file), { recursive: true });
            await writeFile(file, body);
        },
        async delete(keys) {
            await Promise.all(keys.map((key) => rm(resolve(key), { force: true })));
        },
    };
}
