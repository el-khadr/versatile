"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

// Grid variant of the card (profiles and search results, M5)
const GRID_CLASS = "grid gap-4 sm:grid-cols-2";

/** Mirrors ShowcaseCard (same padding and block heights); flat blocks, no borders. */
export function ShowcaseCardSkeleton({ showOwner = true }: { showOwner?: boolean }) {
    return (
        <div
            aria-hidden="true"
            className="flex h-full flex-col gap-4 rounded-[24px] p-5"
        >
            {showOwner && (
                <div className="flex items-center gap-3">
                    <Skeleton radius="full" className="size-11 shrink-0" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-3 w-20" />
                    </div>
                </div>
            )}

            <div className="space-y-2">
                <Skeleton radius="md" className="h-6 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
            </div>

            <Skeleton radius="lg" className="h-[4.75rem] w-full" />

            <div className="mt-auto flex min-h-9 items-center justify-between gap-3 pt-1">
                <Skeleton className="h-3 w-24" />
            </div>
        </div>
    );
}

export function ShowcaseGridSkeleton({ count = 6, showOwner = true }: { count?: number; showOwner?: boolean }) {
    const tc = useTranslations("Common");

    return (
        <>
            <span role="status" className="sr-only">
                {tc("loading")}
            </span>
            <div aria-hidden="true" className={GRID_CLASS}>
                {Array.from({ length: count }, (_, i) => (
                    <ShowcaseCardSkeleton key={i} showOwner={showOwner} />
                ))}
            </div>
        </>
    );
}
