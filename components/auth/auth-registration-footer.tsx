"use client";

import Link from "next/link";

type AuthRegistrationFooterProps = {
    mode: "join" | "signin";
    year?: number;
    onSwitchMode: (nextMode: "join" | "signin") => void;
};

export function AuthRegistrationFooter({
    mode,
    year = 2026,
    onSwitchMode,
}: AuthRegistrationFooterProps) {
    return (
        <footer className="space-y-3 pt-6 text-xs text-neutral-400 grayscale">
            <div>
                {mode === "join" ? (
                    <p>
                        Already joined?{" "}
                        <button
                            type="button"
                            onClick={() => onSwitchMode("signin")}
                            className="rounded-[12px] px-2 py-1 font-medium text-neutral-300 select-none transition-colors duration-100 hover:text-white"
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
                            className="rounded-[12px] px-2 py-1 font-medium text-neutral-300 select-none transition-colors duration-100 hover:text-white"
                        >
                            Join
                        </button>
                    </p>
                )}
            </div>

            {/* Foot Registration */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-neutral-900 pt-3 text-[11px] text-neutral-500 grayscale">
                <span>© {year} Versatile</span>
                <Link
                    href="/terms"
                    className="select-none transition-colors duration-100 hover:text-neutral-300"
                >
                    Terms
                </Link>
                <Link
                    href="/privacy"
                    className="select-none transition-colors duration-100 hover:text-neutral-300"
                >
                    Privacy
                </Link>
                <Link
                    href="/security"
                    className="select-none transition-colors duration-100 hover:text-neutral-300"
                >
                    Security
                </Link>
            </div>
        </footer>
    );
}