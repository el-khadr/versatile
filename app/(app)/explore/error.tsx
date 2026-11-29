"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { FEED_HEIGHT } from "@/components/showcase/feed/layout";

export default function ExploreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    const t = useTranslations("Explore.error");

    return (
        <div className={`${FEED_HEIGHT} flex items-center justify-center px-6`}>
            <div role="alert" className="flex flex-col items-center gap-3 text-center">
                <span
                    aria-hidden="true"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] border border-neutral-800 bg-neutral-950 text-neutral-300 light:border-neutral-200 light:bg-neutral-100 light:text-neutral-600"
                >
                    <TriangleAlert size={22} strokeWidth={1.85} />
                </span>
                <h2 className="text-base font-semibold text-neutral-100 light:text-neutral-900">{t("title")}</h2>
                <p className="max-w-sm text-sm text-neutral-400 light:text-neutral-600">{t("body")}</p>
                <button
                    type="button"
                    onClick={reset}
                    className="mt-2 inline-flex h-10 items-center rounded-[12px] px-4 text-sm font-medium text-neutral-200 select-none transition-colors duration-100 inset-ring-2 inset-ring-neutral-800 hover:bg-neutral-800/60 light:text-neutral-800 light:inset-ring-neutral-200 light:hover:bg-neutral-100"
                >
                    {t("retry")}
                </button>
            </div>
        </div>
    );
}
