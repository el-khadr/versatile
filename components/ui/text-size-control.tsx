"use client";

import { useTranslations } from "next-intl";
import { TEXT_SIZES, useTextSize } from "@/components/text-size";

// Glyph sizes for the "Aa" samples (rem, so they follow the root size too)
const SAMPLE_SIZES = ["0.6875rem", "0.8125rem", "0.9375rem", "1.0625rem"];

const SECTION_LABEL =
    "text-[0.6875rem] leading-none text-neutral-400 light:text-neutral-600";

/** Segmented control for the UI text size, shared by the accessibility menu and the settings dialog. */
export function TextSizeControl() {
    const t = useTranslations("Accessibility");
    const { textSize, setTextSize } = useTextSize();
    const currentSizeLabel = t(`textSize.${textSize}`);

    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between">
                <span className={SECTION_LABEL}>{t("textSize.label")}</span>
                <span
                    aria-live="polite"
                    className={`${SECTION_LABEL} text-neutral-500 light:text-neutral-500`}
                >
                    {currentSizeLabel}
                </span>
            </div>
            <div
                role="group"
                aria-label={t("textSize.label")}
                className="flex w-full items-center gap-0.5 rounded-[12px] border border-neutral-700/60 bg-neutral-900/50 p-0.5 text-xs light:border-neutral-300 light:bg-neutral-200/60"
            >
                {TEXT_SIZES.map((value, index) => {
                    const isSelected = textSize === value;
                    const label = t(`textSize.${value}`);
                    return (
                        <button
                            key={value}
                            type="button"
                            onClick={() => setTextSize(value)}
                            aria-pressed={isSelected}
                            aria-label={label}
                            title={label}
                            className={`inline-flex h-7 flex-1 items-center justify-center rounded-[8px] font-medium leading-none select-none transition-colors duration-100 ${isSelected
                                ? "bg-neutral-700 text-neutral-100 light:bg-white light:text-neutral-900 light:shadow-sm"
                                : "text-neutral-400 hover:text-neutral-200 light:text-neutral-500 light:hover:text-neutral-900"
                                }`}
                        >
                            <span
                                aria-hidden="true"
                                style={{ fontSize: SAMPLE_SIZES[index] }}
                            >
                                Aa
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
