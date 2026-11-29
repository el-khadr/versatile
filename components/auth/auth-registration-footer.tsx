"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AccessibilityMenu } from "@/components/auth/accessibility-menu";
import { Skeleton } from "@/components/ui/skeleton";

const FALLBACK_YEAR = 2026;

function subscribeNoop() {
    return () => { };
}

// Server/prerender uses the fixed fallback (no `new Date()` there);
// the browser then switches to the real current year after hydration.
function useCurrentYear(override?: number) {
    const clientYear = useSyncExternalStore(
        subscribeNoop,
        () => new Date().getFullYear(),
        () => FALLBACK_YEAR
    );
    return override ?? clientYear;
}

type AuthRegistrationFooterProps = {
    mode: "join" | "signin";
    year?: number;
    /** Shows a skeleton in place of the "already joined / new here" row */
    loading?: boolean;
    onSwitchMode: (nextMode: "join" | "signin") => void;
};

export function AuthRegistrationFooter({
    mode,
    year,
    loading = false,
    onSwitchMode,
}: AuthRegistrationFooterProps) {
    const t = useTranslations("Footer");
    const displayYear = useCurrentYear(year);
    return (
        <footer className="space-y-3 pt-6 text-xs text-neutral-400 light:text-neutral-600 grayscale">
            <div>
                {loading ? (
                    <div aria-hidden="true" className="flex h-6 items-center gap-3">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-3 w-10" />
                    </div>
                ) : mode === "join" ? (
                    <p>
                        {t("alreadyJoined")}{" "}
                        <button
                            type="button"
                            onClick={() => onSwitchMode("signin")}
                            className="rounded-[12px] px-2 py-1 font-medium text-neutral-300 light:text-neutral-700 select-none transition-colors duration-100 hover:text-neutral-100 light:hover:text-neutral-900"
                        >
                            {t("signIn")}
                        </button>
                    </p>
                ) : (
                    <p>
                        {t("newToVersatile")}{" "}
                        <button
                            type="button"
                            onClick={() => onSwitchMode("join")}
                            className="rounded-[12px] px-2 py-1 font-medium text-neutral-300 light:text-neutral-700 select-none transition-colors duration-100 hover:text-neutral-100 light:hover:text-neutral-900"
                        >
                            {t("join")}
                        </button>
                    </p>
                )}
            </div>

            {/* Foot Registration */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-neutral-800/80 light:border-neutral-200 pt-3 text-[0.6875rem] text-neutral-500 light:text-neutral-400 grayscale">
                <span dir="auto">{t("copyright", { year: String(displayYear) })}</span>
                <Link
                    href="/terms"
                    className="select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                >
                    {t("terms")}
                </Link>
                <Link
                    href="/privacy"
                    className="select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                >
                    {t("privacy")}
                </Link>
                <Link
                    href="/security"
                    className="select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                >
                    {t("security")}
                </Link>
                <AccessibilityMenu />
            </div>
        </footer>
    );
}