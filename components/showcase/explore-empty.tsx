import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { FEED_HEIGHT } from "@/components/showcase/feed/layout";

export function ExploreEmpty() {
    const t = useTranslations("Explore.empty");

    return (
        <div className={`${FEED_HEIGHT} flex flex-col items-center justify-center gap-3 px-6 text-center`}>
            <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] border border-neutral-800 bg-neutral-950 text-neutral-300 light:border-neutral-200 light:bg-neutral-100 light:text-neutral-600"
            >
                <Sparkles size={22} strokeWidth={1.85} />
            </span>
            <h2 className="text-base font-semibold text-neutral-100 light:text-neutral-900">
                {t("title")}
            </h2>
            <p className="max-w-sm text-sm text-neutral-400 light:text-neutral-600">{t("body")}</p>
        </div>
    );
}
