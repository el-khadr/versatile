"use client";

import { Laptop, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme, type ThemePreference } from "@/components/theme-provider";

const THEME_OPTIONS: {
    value: ThemePreference;
    icon: typeof Moon;
}[] = [
        { value: "dark", icon: Moon },
        { value: "light", icon: Sun },
        { value: "device", icon: Laptop },
    ];

export function ThemeSwitcher({
    className = "",
    stretch = false,
}: {
    className?: string;
    /** Full-width segmented control (used inside the accessibility panel). */
    stretch?: boolean;
}) {
    const t = useTranslations("Accessibility.theme");
    const { theme, setTheme } = useTheme();

    return (
        <div
            role="group"
            aria-label={t("label")}
            className={`items-center gap-0.5 rounded-[12px] border p-0.5 text-xs ${stretch
                ? "flex w-full border-neutral-700/60 bg-neutral-900/50 light:border-neutral-300 light:bg-neutral-200/60"
                : "inline-flex border-neutral-700/60 bg-neutral-800/60 light:border-neutral-200 light:bg-neutral-100"
                } ${className}`}
        >
            {THEME_OPTIONS.map(({ value, icon: Icon }) => {
                const isSelected = theme === value;
                return (
                    <button
                        key={value}
                        type="button"
                        onClick={() => setTheme(value)}
                        aria-pressed={isSelected}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-[8px] px-2.5 font-medium select-none transition-colors duration-100 ${stretch ? "flex-1 justify-center" : ""} ${isSelected
                            ? "bg-neutral-700 text-neutral-100 light:bg-white light:text-neutral-900 light:shadow-sm"
                            : "text-neutral-400 hover:text-neutral-200 light:text-neutral-500 light:hover:text-neutral-900"
                            }`}
                    >
                        <Icon size="0.75rem" strokeWidth={1.75} aria-hidden="true" />
                        <span>{t(value)}</span>
                    </button>
                );
            })}
        </div>
    );
}