"use client";

import { useTranslations } from "next-intl";
import { Logo } from "@/components/ui/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthRegistrationFooter } from "@/components/auth/auth-registration-footer";

type AuthSkeletonProps = {
    mode: "join" | "signin";
};

/** Outlined control (same border colors as the real inputs) with skeleton content inside */
function FieldShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-12 w-full items-center rounded-[12px] border border-neutral-700/80 light:border-neutral-300">
            {children}
        </div>
    );
}

function FieldLabelRow() {
    return (
        <div className="mb-2 flex items-center justify-between">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-16" />
        </div>
    );
}

/**
 * Loading state for the join / sign-in pages.
 * Mirrors the layout of AuthSplitShell (same wrappers, spacing and control
 * heights) so nothing jumps when the real page replaces it.
 * The footer is static, so the real one is rendered (no placeholder).
 * Keep it in sync with components/auth/auth-split-shell.tsx.
 */
export function AuthSkeleton({ mode }: AuthSkeletonProps) {
    const tc = useTranslations("Common");

    return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-neutral-900 px-6 tracking-[-0.015em] text-neutral-100 light:bg-white light:text-neutral-900 lg:px-8">
            <section className="relative flex min-h-dvh w-full max-w-md flex-col justify-between bg-transparent py-10">
                <span role="status" className="sr-only">
                    {tc("loading")}
                </span>

                <header
                    aria-hidden="true"
                    className="absolute top-6 start-0 z-30 flex w-full items-center justify-between bg-neutral-900/45 py-2 backdrop-blur-md light:bg-white/60"
                >
                    <span className="inline-flex items-center justify-center">
                        <Logo size={16} className="text-neutral-400 light:text-neutral-500" />
                    </span>
                </header>

                <div aria-hidden="true" className="my-auto py-12">
                    {/* Title + subtitle */}
                    <div className="mb-8 space-y-1.5">
                        <h1 className="text-[1.5rem] font-bold leading-tight">
                            <Skeleton inline radius="md" className="h-[0.8em] w-28" />
                        </h1>
                        <p className="text-sm">
                            <Skeleton inline className="h-[0.75em] w-64 max-w-full" />
                        </p>
                    </div>

                    <div className="space-y-5">
                        {/* Mobile field */}
                        <div>
                            <FieldLabelRow />
                            <FieldShell>
                                <Skeleton radius="md" className="ms-1.5 h-9 w-[4.5rem] shrink-0" />
                                <span className="mx-1 h-5 w-px shrink-0 bg-neutral-700 light:bg-neutral-300" />
                                <Skeleton className="ms-2 h-3.5 w-36 max-w-[50%]" />
                            </FieldShell>
                        </div>

                        {/* Password field (join only, as in the real page) */}
                        {mode === "join" && (
                            <div className="-mx-1 -mt-1! mb-4! px-1 py-1">
                                <div className="mb-2 flex items-center justify-between">
                                    <Skeleton className="h-3 w-16" />
                                </div>
                                <FieldShell>
                                    <Skeleton className="ms-4 size-4" />
                                    <Skeleton className="ms-4 h-3.5 w-32 max-w-[50%]" />
                                </FieldShell>
                            </div>
                        )}

                        {/* Primary button: same look as the real disabled state */}
                        <div className="mt-3 flex h-12 w-full items-center justify-center rounded-[12px] inset-ring-2 inset-ring-neutral-800 light:inset-ring-neutral-200">
                            <Skeleton className="h-3 w-16" />
                        </div>
                    </div>

                    {/* Third-party providers button */}
                    <div className="mt-4 flex h-12 w-full items-center justify-center rounded-[12px]">
                        <Skeleton className="h-3 w-40 max-w-[60%]" />
                    </div>
                </div>

                <AuthRegistrationFooter mode={mode} onSwitchMode={() => {}} />
            </section>
        </div>
    );
}
