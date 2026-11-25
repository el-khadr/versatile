"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { AccessibilityMenu } from "@/components/auth/accessibility-menu";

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
    onSwitchMode: (nextMode: "join" | "signin") => void;
};

export function AuthRegistrationFooter({
    mode,
    year,
    onSwitchMode,
}: AuthRegistrationFooterProps) {
    const displayYear = useCurrentYear(year);
    return (
        <footer className="space-y-3 pt-6 text-xs text-neutral-400 light:text-neutral-600 grayscale">
            <div>
                {mode === "join" ? (
                    <p>
                        Already joined?{" "}
                        <button
                            type="button"
                            onClick={() => onSwitchMode("signin")}
                            className="rounded-[12px] px-2 py-1 font-medium text-neutral-300 light:text-neutral-700 select-none transition-colors duration-100 hover:text-neutral-100 light:hover:text-neutral-900"
                        >
                            Sign In
                        </button>
                    </p>
                ) : (
                    <p>
                        New to Versatile?{" "}
                        <button
                            type="button"
                            onClick={() => onSwitchMode("join")}
                            className="rounded-[12px] px-2 py-1 font-medium text-neutral-300 light:text-neutral-700 select-none transition-colors duration-100 hover:text-neutral-100 light:hover:text-neutral-900"
                        >
                            Join
                        </button>
                    </p>
                )}
            </div>

            {/* Foot Registration */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-neutral-800/80 light:border-neutral-200 pt-3 text-[0.6875rem] text-neutral-500 light:text-neutral-400 grayscale">
                <span>© {displayYear} Versatile</span>
                <Link
                    href="/terms"
                    className="select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                >
                    Terms
                </Link>
                <Link
                    href="/privacy"
                    className="select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                >
                    Privacy
                </Link>
                <Link
                    href="/security"
                    className="select-none transition-colors duration-100 hover:text-neutral-300 light:hover:text-neutral-700"
                >
                    Security
                </Link>
                <AccessibilityMenu />
            </div>
        </footer>
    );
}