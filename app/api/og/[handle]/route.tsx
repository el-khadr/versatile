import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { getPublicProfile } from "@/modules/profile/queries";
import { validateHandle } from "@/modules/onboarding/rules";
import { BidiText, isRtlText } from "@/lib/og/bidi";

const SIZE = { width: 1200, height: 630 };

const load = (url: URL) => readFile(fileURLToPath(url));

/** Read once, on the first request (not when the module loads, so builds never touch the files). */
let fonts: Promise<[Buffer, Buffer, Buffer, Buffer]> | undefined;
function loadFonts() {
    fonts ??= Promise.all([
        load(new URL("../fonts/inter-400.ttf", import.meta.url)),
        load(new URL("../fonts/inter-700.ttf", import.meta.url)),
        load(new URL("../fonts/readex-400.ttf", import.meta.url)),
        load(new URL("../fonts/readex-700.ttf", import.meta.url)),
    ]);
    return fonts;
}

/** First letters of the first two words. In Arabic they are kept apart (a joiner would fuse them into one ligature). */
function initialsOf(name: string, rtl: boolean) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => Array.from(word)[0] ?? "")
        .join(rtl ? "\u200c" : "")
        .toUpperCase();
}

/** Share image of a profile (1200x630): name, type, fields and handle. Public profiles only. */
export async function GET(_request: Request, { params }: { params: Promise<{ handle: string }> }) {
    const parsed = validateHandle((await params).handle);
    const profile = parsed.ok ? await getPublicProfile(parsed.value) : null;
    if (!profile) return new Response(null, { status: 404 });

    const [ts, tp] = await Promise.all([getTranslations("Skills"), getTranslations("Showcase.publisher")]);
    const type = profile.accountType === "viewer" ? null : tp(profile.accountType);
    const detail =
        profile.accountType === "business"
            ? (profile.organization ?? "")
            : [profile.skill, ...profile.secondarySkills]
                  .filter((slug) => slug !== null)
                  .map((slug) => ts(slug))
                  .join(" · ");
    const subtitle = [type, detail].filter(Boolean).join(" · ");

    const rtl = isRtlText(profile.displayName);
    const nameSize = profile.displayName.length > 28 ? 56 : profile.displayName.length > 18 ? 68 : 84;
    const [inter400, inter700, readex400, readex700] = await loadFonts();

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    background: "#171717",
                    color: "#f5f5f5",
                    padding: "64px 72px",
                    fontFamily: "Inter, Readex",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", columnGap: 16 }}>
                        <svg width="60" height="40" viewBox="0 0 48 32" fill="none">
                            <path
                                fill="#f5f5f5"
                                d="M16,24c0,4.42,3.58,8,8,8,4.42,0,8-3.58,8-8s3.58-8,8-8h0c5.85,0,8-2.15,8-8,0-5.85-2.15-8-8-8-5.85,0-8,2.15-8,8,0,4.42-3.58,8-8,8-4.42,0-8-3.58-8-8C16,2.15,13.85,0,8,0,2.15,0,0,2.15,0,8c0,5.85,2.15,8,8,8h0c4.42,0,8,3.58,8,8Z"
                            />
                        </svg>
                        <div style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>Versatile</div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: rtl ? "flex-end" : "flex-start", rowGap: 22 }}>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 132,
                            height: 132,
                            borderRadius: 66,
                            background: "#262626",
                            fontSize: 52,
                            fontWeight: 700,
                        }}
                    >
                        {initialsOf(profile.displayName, rtl)}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", columnGap: 20, flexDirection: rtl ? "row-reverse" : "row" }}>
                        <BidiText text={profile.displayName} paragraphRtl={rtl} style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.15 }} />
                        {profile.badge && (
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                                <circle cx="12" cy="12" r="10" fill="#a3a3a3" />
                                <path d="m8 12.4 2.6 2.6L16 9.6" stroke="#171717" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                    </div>
                    {subtitle && <BidiText text={subtitle} paragraphRtl={rtl} style={{ fontSize: 36, color: "#a3a3a3", lineHeight: 1.3 }} />}
                </div>

                <div style={{ display: "flex", justifyContent: rtl ? "flex-end" : "flex-start", fontSize: 36, color: "#d4d4d4" }}>@{profile.handle}</div>
            </div>
        ),
        {
            ...SIZE,
            fonts: [
                { name: "Inter", data: inter400, weight: 400, style: "normal" },
                { name: "Inter", data: inter700, weight: 700, style: "normal" },
                { name: "Readex", data: readex400, weight: 400, style: "normal" },
                { name: "Readex", data: readex700, weight: 700, style: "normal" },
            ],
            headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
        },
    );
}
