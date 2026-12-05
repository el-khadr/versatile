import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createLocalStorage } from "./local";
import { createR2Storage } from "./r2";
import { createUploadToken, verifyUploadToken } from "./token";
import { ObjectTooLargeError, assertStorageKey } from "./types";

const dir = mkdtempSync(path.join(os.tmpdir(), "versatile-storage-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("storage keys", () => {
    it("accepts generated keys and refuses anything else", () => {
        expect(() => assertStorageKey("uploads/user1/3f2a-uuid")).not.toThrow();
        expect(() => assertStorageKey("images/u/id_thumb.webp")).not.toThrow();
        for (const bad of ["", "/abs", "../etc/passwd", "a/../b", "a//b", "a/", "a b", "a\\b", "ü"]) {
            expect(() => assertStorageKey(bad)).toThrow();
        }
    });
});

describe("upload tokens", () => {
    const payload = { key: "uploads/u/1", contentType: "image/png", size: 100, exp: Math.floor(Date.now() / 1000) + 60 };
    it("round-trips and expires", () => {
        expect(verifyUploadToken(createUploadToken(payload))).toEqual(payload);
        expect(verifyUploadToken(createUploadToken({ ...payload, exp: 1 }))).toBeNull();
    });
    it("rejects tampering", () => {
        const [body, signature] = createUploadToken(payload).split(".");
        const forged = Buffer.from(JSON.stringify({ ...payload, key: "uploads/other/1" })).toString("base64url");
        expect(verifyUploadToken(`${forged}.${signature}`)).toBeNull();
        expect(verifyUploadToken(`${body}.x${signature}`)).toBeNull();
        expect(verifyUploadToken("garbage")).toBeNull();
        expect(verifyUploadToken(`${body}.${signature}.extra`)).toBeNull();
    });
});

describe("local storage", () => {
    const storage = createLocalStorage(path.join(dir, "files"));
    it("stores, reads, measures and deletes", async () => {
        await storage.put("images/u/a.webp", Buffer.from("hello"), { contentType: "image/webp" });
        expect(await storage.head("images/u/a.webp")).toEqual({ size: 5 });
        expect((await storage.get("images/u/a.webp", 10))?.toString()).toBe("hello");
        await expect(storage.get("images/u/a.webp", 3)).rejects.toBeInstanceOf(ObjectTooLargeError);
        await storage.delete(["images/u/a.webp", "images/u/missing.webp"]);
        expect(await storage.head("images/u/a.webp")).toBeNull();
        expect(await storage.get("images/u/a.webp", 10)).toBeNull();
    });
    it("refuses keys that escape the folder", async () => {
        await expect(storage.put("../evil", Buffer.from("x"), { contentType: "text/plain" })).rejects.toThrow();
        await expect(storage.get("a/../../evil", 10)).rejects.toThrow();
    });
    it("presigns a URL for the development upload route", async () => {
        const signed = await storage.presignUpload({ key: "uploads/u/1", contentType: "image/png", size: 10 });
        expect(signed.method).toBe("PUT");
        expect(signed.url.startsWith("/api/storage/upload?token=")).toBe(true);
        const token = new URL(signed.url, "http://localhost").searchParams.get("token")!;
        expect(verifyUploadToken(token)).toMatchObject({ key: "uploads/u/1", contentType: "image/png", size: 10 });
    });
});

describe("R2 presigned upload", () => {
    const storage = createR2Storage({ accountId: "acc123", accessKeyId: "AKID", secretAccessKey: "secret", bucket: "versatile-media" });
    it("signs the type and the exact size into the URL", async () => {
        const signed = await storage.presignUpload({ key: "uploads/u/1", contentType: "image/webp", size: 4096, expiresInSec: 300 });
        const url = new URL(signed.url);
        expect(url.host).toBe("acc123.r2.cloudflarestorage.com");
        expect(url.pathname).toBe("/versatile-media/uploads/u/1");
        expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
        expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
        expect(url.searchParams.get("X-Amz-SignedHeaders")).toContain("content-length");
        expect(url.searchParams.get("X-Amz-SignedHeaders")).toContain("content-type");
        expect(signed.method).toBe("PUT");
        expect(signed.headers).toEqual({ "Content-Type": "image/webp" });
    });
    it("a different size or key gives a different signature", async () => {
        const a = await storage.presignUpload({ key: "uploads/u/1", contentType: "image/webp", size: 4096 });
        const b = await storage.presignUpload({ key: "uploads/u/1", contentType: "image/webp", size: 4097 });
        const c = await storage.presignUpload({ key: "uploads/u/2", contentType: "image/webp", size: 4096 });
        const sig = (u: string) => new URL(u).searchParams.get("X-Amz-Signature");
        expect(new Set([sig(a.url), sig(b.url), sig(c.url)]).size).toBe(3);
    });
});
