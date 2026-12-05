import { NextResponse } from "next/server";
import { getStorage } from "@/lib/storage";
import { assertStorageKey } from "@/lib/storage/types";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
const MAX_BYTES = 20 * 1024 * 1024;

/** Development only: serves processed images, standing in for the CDN in front of R2. Raw uploads are never served. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
    const storage = getStorage();
    const key = (await params).key.join("/");
    if (storage.kind !== "local" || !key.startsWith("images/")) return new NextResponse(null, { status: 404 });

    try {
        assertStorageKey(key);
    } catch {
        return new NextResponse(null, { status: 404 });
    }
    const body = await storage.get(key, MAX_BYTES);
    if (!body) return new NextResponse(null, { status: 404 });

    const type = TYPES[key.split(".").pop() ?? ""] ?? "application/octet-stream";
    return new NextResponse(new Uint8Array(body), {
        headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
}
