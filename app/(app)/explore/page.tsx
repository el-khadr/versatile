import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { ShowcaseFeed } from "@/components/showcase/showcase-feed";
import { FeedSkeleton } from "@/components/showcase/feed/feed-skeleton";

// Signed-in page: its content depends on the session, so the dev-only instant-navigation check (which renders without one) does not apply.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Metadata");
    return { title: t("explore") };
}

export default function ExplorePage() {
    const t = useTranslations("Explore");

    return (
        <>
            <h1 className="sr-only">{t("title")}</h1>
            <Suspense fallback={<FeedSkeleton />}>
                <ShowcaseFeed />
            </Suspense>
        </>
    );
}
