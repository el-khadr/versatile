import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

export type UploadTokenPayload = { key: string; contentType: string; size: number; exp: number };

const DEV_SECRET = "versatile-development-storage-secret";

function secret() {
    return env().BETTER_AUTH_SECRET ?? DEV_SECRET;
}

function sign(body: string) {
    return createHmac("sha256", secret()).update(body).digest("base64url");
}

/** Signed, expiring permission to upload one object to the local development storage (the R2 equivalent is a presigned URL). */
export function createUploadToken(payload: UploadTokenPayload): string {
    const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
    return `${body}.${sign(body)}`;
}

export function verifyUploadToken(token: string, now: Date = new Date()): UploadTokenPayload | null {
    const [body, signature, extra] = token.split(".");
    if (!body || !signature || extra !== undefined) return null;
    const expected = Buffer.from(sign(body));
    const received = Buffer.from(signature);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    try {
        const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf-8")) as UploadTokenPayload;
        if (typeof payload.key !== "string" || typeof payload.contentType !== "string") return null;
        if (!Number.isInteger(payload.size) || !Number.isFinite(payload.exp) || payload.exp * 1000 < now.getTime()) return null;
        return payload;
    } catch {
        return null;
    }
}
