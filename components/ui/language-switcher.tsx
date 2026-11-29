"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";

export function LanguageSwitcher() {
    const t = useTranslations("Accessibility.language");
    const locale = useLocale();
    const [isPending, startTransition] = useTransition();

    function handleSelect(next: Locale) {
        if (next === locale || isPending) return;
        startTransition(async () => {
            await setLocale(next);
        });
    }

    return (
        <div
            role="group"
            aria-label={t("label")}
            aria-busy={isPending}
            className="flex w-full items-center gap-0.5 rounded-[12px] border border-neutral-700/60 bg-neutral-900/50 p-0.5 text-xs light:border-neutral-300 light:bg-neutral-200/60"
        >
            {LOCALES.map((value) => {
                const isSelected = locale === value;
                return (
                    <button
                        key={value}
                        type="button"
                        lang={value}
                        dir={LOCALE_META[value].dir}
                        onClick={() => handleSelect(value)}
                        aria-pressed={isSelected}
                        className={`inline-flex h-7 flex-1 items-center justify-center rounded-[8px] px-2.5 font-medium leading-none select-none transition-colors duration-100 ${isSelected
                            ? "bg-neutral-700 text-neutral-100 light:bg-white light:text-neutral-900 light:shadow-sm"
                            : "text-neutral-400 hover:text-neutral-200 light:text-neutral-500 light:hover:text-neutral-900"
                            }`}
                    >
                        {LOCALE_META[value].label}
                    </button>
                );
            })}
        </div>
    );
}
