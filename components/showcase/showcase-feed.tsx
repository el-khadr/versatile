import { ExploreEmpty } from "@/components/showcase/explore-empty";
import { Feed } from "@/components/showcase/feed/feed";
import { getShowcaseRepository } from "@/lib/data";
import { likedCardIds, invitedCardIds } from "@/modules/engagement/store";
import { requireUser } from "@/modules/identity/current-user";

/** Async server component: the skeleton (Suspense / loading.tsx) shows while the data loads. */
export async function ShowcaseFeed() {
    // Layouts and pages render in parallel, so the layout's check cannot hold back this content:
    // whoever reads the data verifies the session itself (cached per request, so it costs nothing extra).
    const user = await requireUser();

    const { items } = await getShowcaseRepository().list({ limit: 12 });

    if (items.length === 0) return <ExploreEmpty />;
    const ids = items.map((card) => card.id);
    const [likedIds, invitedIds] = await Promise.all([likedCardIds(user.id, ids), invitedCardIds(user.id, ids)]);

    return (
        <Feed
            items={items}
            viewer={{ id: user.id, accountType: user.accountType }}
            likedIds={likedIds}
            invitedIds={invitedIds}
        />
    );
}
