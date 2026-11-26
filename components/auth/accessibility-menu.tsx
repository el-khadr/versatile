"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { TEXT_SIZES, useTextSize } from "@/components/text-size";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

// Glyph sizes for the "Aa" samples (rem, so they follow the root size too)
const SAMPLE_SIZES = ["0.6875rem", "0.8125rem", "0.9375rem", "1.0625rem"];

const SECTION_LABEL =
    "text-[0.6875rem] leading-none text-neutral-400 light:text-neutral-600";

export function AccessibilityMenu() {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const panelId = useId();
    const t = useTranslations("Accessibility");
    const { textSize, setTextSize } = useTextSize();

    const currentSizeLabel = t(`textSize.${textSize}`);

    useEffect(() => {
        if (!open) return;

        function handlePointerDownOutside(event: PointerEvent) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handlePointerDownOutside);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDownOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    return (
        <div ref={wrapperRef} className="relative ms-auto">
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-controls={panelId}
                aria-haspopup="dialog"
                className={`select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700 ${open ? "text-neutral-300 light:text-neutral-700" : ""
                    }`}
            >
                {t("title")}
            </button>

            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        key="accessibility-panel"
                        id={panelId}
                        role="dialog"
                        aria-label={t("title")}
                        initial={{ opacity: 0, scale: 0.96, y: 4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 4 }}
                        transition={{ duration: 0.12, ease: FAST_EASE }}
                        className="absolute end-0 bottom-full z-30 mb-3 w-64 max-w-[calc(100vw-3rem)] origin-bottom-right rtl:origin-bottom-left space-y-4 rounded-[12px] border border-neutral-700/80 bg-neutral-800 p-3 shadow-lg select-none light:border-neutral-300 light:bg-neutral-100"
                    >
                        <p className="text-xs font-medium leading-none text-neutral-200 light:text-neutral-800">
                            {t("title")}
                        </p>

                        <div>
                            <span className={`mb-1.5 block ${SECTION_LABEL}`}>
                                {t("theme.label")}
                            </span>
                            <ThemeSwitcher stretch />
                        </div>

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

                        <div>
                            <span className={`mb-1.5 block ${SECTION_LABEL}`}>
                                {t("language.label")}
                            </span>
                            <LanguageSwitcher />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}