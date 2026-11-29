"use client";

import { useTranslations } from "next-intl";
import { Logo } from "@/components/ui/logo";
import { Skeleton } from "@/components/ui/skeleton";

/** Generic page loading state, used by routes that have no dedicated skeleton */
export function PageSkeleton() {
    const tc = useTranslations("Common");

    return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-neutral-900 px-6 text-neutral-100 light:bg-white light:text-neutral-900 lg:px-8">
            <section className="w-full max-w-md space-y-8 py-10">
                <span role="status" className="sr-only">
                    {tc("loading")}
                </span>
                <div aria-hidden="true" className="space-y-8">
                    <Logo size={16} className="text-neutral-400 light:text-neutral-500" />
                    <div className="space-y-3">
                        <Skeleton radius="md" className="h-6 w-40" />
                        <Skeleton className="h-3.5 w-full" />
                        <Skeleton className="h-3.5 w-11/12" />
                        <Skeleton className="h-3.5 w-2/3" />
                    </div>
                    <div className="flex gap-3">
                        <Skeleton radius="lg" className="h-12 w-36" />
                        <Skeleton radius="lg" className="h-12 w-28" />
                    </div>
                </div>
            </section>
        </div>
    );
}
