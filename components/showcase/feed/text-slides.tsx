import { ArrowUpRight, Link2, PenLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { FLAT_SURFACE } from "@/components/showcase/feed/placeholder-art";
import { hostnameOf } from "@/lib/media";
import type { Proof } from "@/modules/showcase/schema";

const FRAME = `absolute inset-0 flex flex-col items-start justify-center gap-4 px-8 pt-16 pb-44 ${FLAT_SURFACE}`;

export function LinkSlide({ proof }: { proof: Extract<Proof, { kind: "link" }> }) {
    const t = useTranslations("Showcase");

    return (
        <div className={FRAME}>
            <span
                aria-hidden="true"
                className="inline-flex size-16 items-center justify-center rounded-[24px] bg-neutral-700 text-neutral-100 light:bg-neutral-300 light:text-neutral-900"
            >
                <Link2 size={28} strokeWidth={1.6} />
            </span>
            <p dir="auto" className="w-full text-xl leading-snug font-semibold">{proof.title}</p>
            <p dir="ltr" className="w-full text-left text-sm text-neutral-400 light:text-neutral-600">
                {hostnameOf(proof.url)}
            </p>
            <a
                href={proof.url}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="mt-2 inline-flex h-11 items-center gap-2 rounded-[12px] bg-neutral-700 px-5 text-sm font-semibold text-neutral-100 transition-colors duration-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:active:bg-neutral-500"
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
        <div className={FRAME}>
            <PenLine size={26} strokeWidth={1.6} aria-hidden="true" className="text-neutral-500" />
            <span className="sr-only">{t("update")}</span>
            <p dir="auto" className="w-full text-[1.375rem] leading-relaxed font-semibold">{proof.body}</p>
        </div>
    );
}
