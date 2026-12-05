import { useTranslations } from "next-intl";
import { ShowcaseGridSkeleton } from "@/components/showcase/showcase-skeleton";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
    const t = useTranslations("Search");

    return (
        <div className="mx-auto w-full max-w-3xl px-6 pt-10 pb-28 md:pb-12">
            <span className="sr-only">{t("title")}</span>
            <div aria-hidden="true" className="mb-8 space-y-4">
                <Skeleton radius="md" className="h-7 w-32" />
                <Skeleton radius="lg" className="h-12 w-full" />
                <div className="flex flex-wrap gap-2">
                    {Array.from({ length: 5 }, (_, i) => (
                        <Skeleton key={i} radius="lg" className="h-9 w-24" />
                    ))}
                </div>
            </div>
            <ShowcaseGridSkeleton count={4} />
        </div>
    );
}
