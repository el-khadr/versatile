import { randomUUID } from "node:crypto";
import { and, count, eq, gte, inArray, lt } from "drizzle-orm";
import { getDb } from "@/db/client";
import { upload } from "@/db/schema";
import { thumbKeyOf } from "@/lib/media";
import { ObjectTooLargeError, type ObjectStorage, type PresignedUpload } from "@/lib/storage/types";
import { processImage, type ImageError } from "./image";
import {
    MAX_IMAGE_BYTES,
    MAX_UNATTACHED_UPLOADS,
    ORPHAN_TTL_MS,
    PRESIGN_TTL_SEC,
    UPLOADS_PER_HOUR,
    isImageType,
    publishDenial,
    type Publisher,
} from "./policy";

export type UploadError =
    | NonNullable<ReturnType<typeof publishDenial>>
    | "invalid_type"
    | "invalid_size"
    | "rate_limited"
    | "too_many_pending"
    | "not_found"
    | "not_uploaded"
    | "too_large"
    | ImageError;

export type Deps = { storage: ObjectStorage; now?: () => Date };

const HOUR_MS = 60 * 60 * 1000;
const IMMUTABLE = "public, max-age=31536000, immutable";

export async function requestUpload(
    actor: Publisher,
    input: { contentType: unknown; size: unknown },
    deps: Deps,
): Promise<{ ok: true; uploadId: string; upload: PresignedUpload } | { ok: false; error: UploadError }> {
    const denial = publishDenial(actor);
    if (denial) return { ok: false, error: denial };
    if (!isImageType(input.contentType)) return { ok: false, error: "invalid_type" };
    const size = input.size;
    if (typeof size !== "number" || !Number.isInteger(size) || size <= 0 || size > MAX_IMAGE_BYTES) {
        return { ok: false, error: "invalid_size" };
    }

    const db = getDb();
    const now = deps.now?.() ?? new Date();
    const [recent] = await db
        .select({ total: count() })
        .from(upload)
        .where(and(eq(upload.userId, actor.id), gte(upload.createdAt, new Date(now.getTime() - HOUR_MS))));
    if ((recent?.total ?? 0) >= UPLOADS_PER_HOUR) return { ok: false, error: "rate_limited" };

    const [open] = await db
        .select({ total: count() })
        .from(upload)
        .where(and(eq(upload.userId, actor.id), inArray(upload.status, ["pending", "ready"])));
    if ((open?.total ?? 0) >= MAX_UNATTACHED_UPLOADS) return { ok: false, error: "too_many_pending" };

    const id = randomUUID();
    const rawKey = `uploads/${actor.id}/${id}`;
    await db.insert(upload).values({ id, userId: actor.id, rawKey, contentType: input.contentType, size, createdAt: now, updatedAt: now });
    const presigned = await deps.storage.presignUpload({ key: rawKey, contentType: input.contentType, size, expiresInSec: PRESIGN_TTL_SEC });
    return { ok: true, uploadId: id, upload: presigned };
}

async function discard(deps: Deps, id: string, rawKey: string) {
    await deps.storage.delete([rawKey]).catch(() => {});
    await getDb().delete(upload).where(eq(upload.id, id));
}

/**
 * Called by the browser after its upload finished. Reads what actually landed in storage, validates and re-encodes it, and replaces
 * the raw object with the processed images (a failed or oversized upload is deleted).
 */
export async function finalizeUpload(
    actor: Publisher,
    uploadId: unknown,
    deps: Deps,
): Promise<
    { ok: true; upload: { id: string; assetKey: string; width: number; height: number } } | { ok: false; error: UploadError }
> {
    const denial = publishDenial(actor);
    if (denial) return { ok: false, error: denial };
    if (typeof uploadId !== "string") return { ok: false, error: "not_found" };

    const db = getDb();
    const [row] = await db.select().from(upload).where(and(eq(upload.id, uploadId), eq(upload.userId, actor.id))).limit(1);
    if (!row) return { ok: false, error: "not_found" };
    if (row.status !== "pending") {
        return row.assetKey && row.width && row.height
            ? { ok: true, upload: { id: row.id, assetKey: row.assetKey, width: row.width, height: row.height } }
            : { ok: false, error: "not_found" };
    }

    const head = await deps.storage.head(row.rawKey);
    if (!head) return { ok: false, error: "not_uploaded" };
    if (head.size > MAX_IMAGE_BYTES) {
        await discard(deps, row.id, row.rawKey);
        return { ok: false, error: "too_large" };
    }

    let raw: Buffer | null;
    try {
        raw = await deps.storage.get(row.rawKey, MAX_IMAGE_BYTES);
    } catch (error) {
        if (error instanceof ObjectTooLargeError) {
            await discard(deps, row.id, row.rawKey);
            return { ok: false, error: "too_large" };
        }
        throw error;
    }
    if (!raw) return { ok: false, error: "not_uploaded" };

    const processed = await processImage(raw);
    if (!processed.ok) {
        await discard(deps, row.id, row.rawKey);
        return { ok: false, error: processed.error };
    }

    const assetKey = `images/${actor.id}/${row.id}.webp`;
    await deps.storage.put(assetKey, processed.main.data, { contentType: "image/webp", cacheControl: IMMUTABLE });
    await deps.storage.put(thumbKeyOf(assetKey), processed.thumb.data, { contentType: "image/webp", cacheControl: IMMUTABLE });
    await deps.storage.delete([row.rawKey]).catch(() => {});
    await db
        .update(upload)
        .set({ status: "ready", assetKey, width: processed.main.width, height: processed.main.height, updatedAt: deps.now?.() ?? new Date() })
        .where(eq(upload.id, row.id));
    return { ok: true, upload: { id: row.id, assetKey, width: processed.main.width, height: processed.main.height } };
}

/** Removes uploads nobody attached within a day (abandoned forms, failed sessions) together with their stored files. */
export async function cleanupOrphanUploads(deps: Deps): Promise<number> {
    const db = getDb();
    const cutoff = new Date((deps.now?.() ?? new Date()).getTime() - ORPHAN_TTL_MS);
    const rows = await db
        .select()
        .from(upload)
        .where(and(inArray(upload.status, ["pending", "ready"]), lt(upload.createdAt, cutoff)));
    if (rows.length === 0) return 0;

    const keys = rows.flatMap((row) => [row.rawKey, ...(row.assetKey ? [row.assetKey, thumbKeyOf(row.assetKey)] : [])]);
    await deps.storage.delete(keys);
    await db.delete(upload).where(inArray(upload.id, rows.map((row) => row.id)));
    return rows.length;
}
