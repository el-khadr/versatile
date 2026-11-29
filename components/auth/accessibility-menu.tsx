"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { TextSizeControl } from "@/components/ui/text-size-control";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const SECTION_LABEL =
    "text-[0.6875rem] leading-none text-neutral-400 light:text-neutral-600";

export function AccessibilityMenu() {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const panelId = useId();
    const t = useTranslations("Accessibility");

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

                        <TextSizeControl />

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