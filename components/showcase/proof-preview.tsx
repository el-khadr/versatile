import Image from "next/image";
import { ArrowUpRight, ImageIcon, Link2, Music, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { formatDuration, hostnameOf, isUserContentKey, mediaUrl, thumbKeyOf } from "@/lib/media";
import type { Proof } from "@/modules/showcase/schema";

const SURFACE =
    "rounded-[16px] bg-neutral-900/70 light:bg-white/80";

/** Preview of a single proof inside a ShowcaseCard (one layout per proof kind). */
export function ProofPreview({ proof }: { proof: Proof }) {
    const t = useTranslations("Showcase.proof");

    switch (proof.kind) {
        case "link":
            return (
                <a
                    href={proof.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className={`group flex items-center gap-3 p-3 transition-colors duration-100 hover:bg-neutral-900 light:hover:bg-white ${SURFACE}`}
                >
                    <span
                        aria-hidden="true"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-neutral-800 text-neutral-300 light:bg-neutral-100 light:text-neutral-600"
                    >
                        <Link2 size={16} strokeWidth={1.85} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="sr-only">{t("link")}: </span>
                        <span dir="auto" className="block truncate text-sm font-medium text-neutral-100 light:text-neutral-900">
                            {proof.title}
                        </span>
                        <span className="block truncate text-xs text-neutral-400 light:text-neutral-600">
                            <bdi dir="ltr">{hostnameOf(proof.url)}</bdi>
                        </span>
                    </span>
                    <ArrowUpRight
                        size={16}
                        strokeWidth={1.85}
                        aria-hidden="true"
                        className="shrink-0 text-neutral-500 transition-colors duration-100 group-hover:text-neutral-300 rtl:-scale-x-100 light:group-hover:text-neutral-700"
                    />
                </a>
            );

        case "image": {
            // Uploaded images have a generated thumbnail; the bundled samples keep the placeholder.
            const src = isUserContentKey(proof.assetKey) ? mediaUrl(thumbKeyOf(proof.assetKey)) : null;
            if (src) {
                return (
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] bg-neutral-900/70 light:bg-white/80">
                        <Image src={src} alt={proof.alt || t("image")} fill sizes="480px" unoptimized className="object-cover" />
                    </div>
                );
            }
            return (
                <div
                    role="img"
                    aria-label={proof.alt || t("image")}
                    className={`flex aspect-[16/10] w-full items-center justify-center text-neutral-600 light:text-neutral-400 ${SURFACE}`}
                >
                    <ImageIcon size={28} strokeWidth={1.5} aria-hidden="true" />
                </div>
            );
        }

        case "video":
            return (
                <div
                    role="img"
                    aria-label={proof.caption ?? t("video")}
                    className={`flex aspect-[16/10] w-full items-center justify-center text-neutral-600 light:text-neutral-400 ${SURFACE}`}
                >
                    <Play size={28} strokeWidth={1.5} aria-hidden="true" />
                    <span className="sr-only">{formatDuration(proof.durationSec)}</span>
                </div>
            );

        case "audio":
            return (
                <div className={`flex items-center gap-3 p-3 ${SURFACE}`}>
                    <span
                        aria-hidden="true"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-neutral-800 text-neutral-300 light:bg-neutral-100 light:text-neutral-600"
                    >
                        <Music size={16} strokeWidth={1.85} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="sr-only">{t("audio")}: </span>
                        <span dir="auto" className="block truncate text-sm font-medium text-neutral-100 light:text-neutral-900">
                            {proof.title}
                        </span>
                        <span className="block text-xs text-neutral-400 tabular-nums light:text-neutral-600">
                            <bdi dir="ltr">{formatDuration(proof.durationSec)}</bdi>
                        </span>
                    </span>
                </div>
            );

        case "update":
            return (
                <blockquote className="border-s-2 border-neutral-700 ps-3 text-sm leading-relaxed text-neutral-300 light:border-neutral-300 light:text-neutral-700">
                    <span className="sr-only">{t("update")}: </span>
                    <span dir="auto" className="line-clamp-3">{proof.body}</span>
                </blockquote>
            );
    }
}
