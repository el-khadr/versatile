"use client";

import { useTranslations } from "next-intl";
import { ACTIONS_POSITION, FEED_HEIGHT, POST_FRAME } from "@/components/showcase/feed/layout";
import { Skeleton } from "@/components/ui/skeleton";

// Bars sit on top of the frame block, so they need their own tint to stay visible.
const BAR = "bg-neutral-700/50 light:bg-neutral-300/70";

/** Mirrors one feed post (same frame, overlay and action positions); flat pulsing blocks. */
export function FeedSkeleton() {
    const tc = useTranslations("Common");

    return (
        <div className={`${FEED_HEIGHT} flex items-center justify-center md:p-4`}>
            <span role="status" className="sr-only">
                {tc("loading")}
            </span>
            <div aria-hidden="true" className={POST_FRAME}>
                <Skeleton radius="none" className="absolute inset-0 md:rounded-[24px]" />

                <div className="absolute inset-x-0 bottom-0 space-y-3 px-4 pb-5 pe-16 md:pe-4">
                    <div className="flex items-center gap-2.5">
                        <Skeleton radius="full" className={`size-9 shrink-0 ${BAR}`} />
                        <div className="space-y-1.5">
                            <Skeleton className={`h-3.5 w-28 ${BAR}`} />
                            <Skeleton className={`h-3 w-20 ${BAR}`} />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Skeleton className={`h-4 w-full ${BAR}`} />
                        <Skeleton className={`h-4 w-2/3 ${BAR}`} />
                    </div>
                </div>

                <div className={ACTIONS_POSITION}>
                    <Skeleton radius="lg" className={`size-12 ${BAR}`} />
                    <Skeleton radius="lg" className={`size-12 ${BAR}`} />
                    <Skeleton radius="lg" className={`size-12 ${BAR}`} />
                </div>
            </div>
        </div>
    );
}
