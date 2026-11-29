import { ExploreEmpty } from "@/components/showcase/explore-empty";
import { Feed } from "@/components/showcase/feed/feed";
import { getShowcaseRepository } from "@/lib/data";

/** Async server component: the skeleton (Suspense / loading.tsx) shows while the data loads. */
export async function ShowcaseFeed() {
    const { items } = await getShowcaseRepository().list({ limit: 12 });

    if (items.length === 0) return <ExploreEmpty />;
    return <Feed items={items} />;
}
