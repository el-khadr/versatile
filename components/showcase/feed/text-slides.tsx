import { ArrowUpRight, Link2, PenLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { gradientFor } from "@/components/showcase/feed/placeholder-art";
import { hostnameOf } from "@/lib/media";
import type { Proof } from "@/modules/showcase/schema";

const FRAME =
    "absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 pt-16 pb-44 text-center text-white";

export function LinkSlide({ proof }: { proof: Extract<Proof, { kind: "link" }> }) {
    const t = useTranslations("Showcase");

    return (
        <div style={gradientFor(proof.id)} className={FRAME}>
            <span
                aria-hidden="true"
                className="inline-flex size-16 items-center justify-center rounded-[24px] bg-white/15"
            >
                <Link2 size={28} strokeWidth={1.6} />
            </span>
            <p dir="auto" className="text-xl leading-snug font-semibold">{proof.title}</p>
            <p className="text-sm text-white/70">
                <bdi dir="ltr">{hostnameOf(proof.url)}</bdi>
            </p>
            <a
                href={proof.url}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="mt-2 inline-flex h-11 items-center gap-2 rounded-[12px] bg-white px-5 text-sm font-semibold text-black transition-transform duration-100 active:scale-95"
            >
                {t("openLink")}
                <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" className="rtl:-scale-x-100" />
            </a>
        </div>
    );
}

export function UpdateSlide({ proof }: { proof: Extract<Proof, { kind: "update" }> }) {
    const t = useTranslations("Showcase.proof");

    return (
        <div style={gradientFor(proof.id)} className={FRAME}>
            <PenLine size={26} strokeWidth={1.6} aria-hidden="true" className="text-white/60" />
            <p className="text-[1.375rem] leading-relaxed font-semibold">
                <span className="sr-only">{t("update")}: </span>
                <span dir="auto">{proof.body}</span>
            </p>
        </div>
    );
}
