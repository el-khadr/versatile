import { NextResponse, type NextRequest } from "next/server";
import { getStorage } from "@/lib/storage";
import { verifyUploadToken } from "@/lib/storage/token";

/** Development only: accepts the upload that a presigned R2 URL would accept in production. */
export async function PUT(request: NextRequest) {
    const storage = getStorage();
    if (storage.kind !== "local") return new NextResponse(null, { status: 404 });

    const token = request.nextUrl.searchParams.get("token");
    const payload = token ? verifyUploadToken(token) : null;
    if (!payload) return NextResponse.json({ error: "invalid_token" }, { status: 403 });

    if (request.headers.get("content-type") !== payload.contentType) {
        return NextResponse.json({ error: "wrong_type" }, { status: 415 });
    }
    const declared = Number(request.headers.get("content-length") ?? NaN);
    if (declared !== payload.size) return NextResponse.json({ error: "wrong_size" }, { status: 413 });

    const body = Buffer.from(await request.arrayBuffer());
    if (body.length !== payload.size) return NextResponse.json({ error: "wrong_size" }, { status: 413 });

    await storage.put(payload.key, body, { contentType: payload.contentType });
    return new NextResponse(null, { status: 200 });
}
