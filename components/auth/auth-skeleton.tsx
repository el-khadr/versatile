"use client";

import { useTranslations } from "next-intl";
import { Logo } from "@/components/ui/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthRegistrationFooter } from "@/components/auth/auth-registration-footer";

type AuthSkeletonProps = {
    mode: "join" | "signin";
};

function FieldLabelRow() {
    return (
        <div className="mb-2 flex items-center justify-between">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-3 w-16" />
        </div>
    );
}

/**
 * Loading state for the join / sign-in pages (flat blocks, no borders or shadows).
 * Mirrors the layout of AuthSplitShell (same wrappers, spacing and control
 * heights) so nothing jumps when the real page replaces it.
 * The footer links stay real; only its "already joined / new here" row is a skeleton.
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
                        <Logo size={16} className="text-neutral-100 light:text-neutral-900" />
                    </span>
                </header>

                <div aria-hidden="true" className="my-auto py-12">
                    {/* Title + subtitle */}
                    <div className="mb-8 space-y-2">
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
                            <Skeleton radius="lg" className="h-12 w-full" />
                        </div>

                        {/* Password field (join only, as in the real page) */}
                        {mode === "join" && (
                            <div className="-mx-1 -mt-1! mb-4! px-1 py-1">
                                <div className="mb-2 flex items-center justify-between">
                                    <Skeleton className="h-3 w-16" />
                                </div>
                                <Skeleton radius="lg" className="h-12 w-full" />
                            </div>
                        )}

                        {/* Primary button */}
                        <Skeleton radius="lg" className="mt-3 h-12 w-full" />
                    </div>

                    {/* Third-party providers button */}
                    <div className="mt-4 flex h-12 w-full items-center justify-center rounded-[12px]">
                        <Skeleton className="h-3 w-40 max-w-[60%]" />
                    </div>
                </div>

                <AuthRegistrationFooter mode={mode} loading onSwitchMode={() => { }} />
            </section>
        </div>
    );
}