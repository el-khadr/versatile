"use server";

import { getStorage } from "@/lib/storage";
import { getCurrentUser } from "@/modules/identity/current-user";
import { finalizeUpload, requestUpload, type UploadError } from "./service";

type Failure = { ok: false; error: UploadError | "unauthenticated" };

export async function requestUploadAction(contentType: string, size: number) {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "unauthenticated" } satisfies Failure;
    return requestUpload(user, { contentType, size }, { storage: getStorage() });
}

export async function finalizeUploadAction(uploadId: string) {
    const user = await getCurrentUser();
    if (!user) return { ok: false, error: "unauthenticated" } satisfies Failure;
    return finalizeUpload(user, uploadId, { storage: getStorage() });
}
