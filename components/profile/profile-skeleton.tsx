import { ShowcaseGridSkeleton } from "@/components/showcase/showcase-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state of a profile: same wrapper, avatar size and spacing as the page. */
export function ProfileSkeleton() {
    return (
        <div className="mx-auto w-full max-w-3xl px-6 pt-10 pb-28 md:pb-12">
            <div aria-hidden="true" className="flex items-start gap-5">
                <Skeleton radius="full" className="size-24 shrink-0" />
                <div className="flex-1 space-y-3 pt-2">
                    <Skeleton radius="md" className="h-7 w-48 max-w-full" />
                    <Skeleton className="h-3.5 w-32" />
                    <div className="flex gap-2 pt-1">
                        <Skeleton radius="md" className="h-6 w-20" />
                        <Skeleton radius="md" className="h-6 w-16" />
                    </div>
                </div>
            </div>
            <div className="mt-10">
                <Skeleton radius="md" className="mb-4 h-5 w-24" />
                <ShowcaseGridSkeleton count={4} showOwner={false} />
            </div>
        </div>
    );
}
