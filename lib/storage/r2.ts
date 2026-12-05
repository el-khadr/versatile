import { AwsClient } from "aws4fetch";
import { assertStorageKey, ObjectTooLargeError, type ObjectStorage } from "./types";

type R2Config = { accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string; endpoint?: string };

/** Cloudflare R2 through its S3-compatible API. Uploads go straight from the browser with a presigned PUT. */
export function createR2Storage(config: R2Config): ObjectStorage {
    const client = new AwsClient({
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
        service: "s3",
        region: "auto",
    });
    const base = `${config.endpoint ?? `https://${config.accountId}.r2.cloudflarestorage.com`}/${config.bucket}`;
    const urlFor = (key: string) => {
        assertStorageKey(key);
        return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
    };

    return {
        async presignUpload({ key, contentType, size, expiresInSec = 600 }) {
            const url = new URL(urlFor(key));
            url.searchParams.set("X-Amz-Expires", String(expiresInSec));
            // allHeaders signs Content-Type and Content-Length too: the URL only accepts this type and exactly this many bytes.
            const signed = await client.sign(url.toString(), {
                method: "PUT",
                headers: { "Content-Type": contentType, "Content-Length": String(size) },
                aws: { signQuery: true, allHeaders: true },
            });
            return { url: signed.url, method: "PUT", headers: { "Content-Type": contentType } };
        },
        async head(key) {
            const response = await client.fetch(urlFor(key), { method: "HEAD" });
            if (response.status === 404) return null;
            if (!response.ok) throw new Error(`R2 HEAD failed (${response.status})`);
            return { size: Number(response.headers.get("content-length") ?? 0) };
        },
        async get(key, maxBytes) {
            const response = await client.fetch(urlFor(key));
            if (response.status === 404) return null;
            if (!response.ok) throw new Error(`R2 GET failed (${response.status})`);
            const declared = Number(response.headers.get("content-length") ?? 0);
            if (declared > maxBytes) {
                await response.body?.cancel();
                throw new ObjectTooLargeError(maxBytes);
            }
            const body = Buffer.from(await response.arrayBuffer());
            if (body.length > maxBytes) throw new ObjectTooLargeError(maxBytes);
            return body;
        },
        async put(key, body, { contentType, cacheControl }) {
            const headers: Record<string, string> = { "Content-Type": contentType };
            if (cacheControl) headers["Cache-Control"] = cacheControl;
            const response = await client.fetch(urlFor(key), { method: "PUT", headers, body: new Uint8Array(body) });
            if (!response.ok) throw new Error(`R2 PUT failed (${response.status})`);
        },
        async delete(keys) {
            for (const key of keys) {
                const response = await client.fetch(urlFor(key), { method: "DELETE" });
                if (!response.ok && response.status !== 404) throw new Error(`R2 DELETE failed (${response.status})`);
            }
        },
    };
}
