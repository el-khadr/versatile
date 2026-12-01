import { ExploreEmpty } from "@/components/showcase/explore-empty";
import { Feed } from "@/components/showcase/feed/feed";
import { getShowcaseRepository } from "@/lib/data";
import { requireUser } from "@/modules/identity/current-user";

/** Async server component: the skeleton (Suspense / loading.tsx) shows while the data loads. */
export async function ShowcaseFeed() {
    // Layouts and pages render in parallel, so the layout's check cannot hold back this content:
    // whoever reads the data verifies the session itself (cached per request, so it costs nothing extra).
    await requireUser();

    const { items } = await getShowcaseRepository().list({ limit: 12 });

    if (items.length === 0) return <ExploreEmpty />;
    return <Feed items={items} />;
}
