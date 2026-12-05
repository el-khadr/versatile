import { cacheLife, cacheTag } from "next/cache";
import { getShowcaseRepository } from "@/lib/data";
import { getPublicProfile } from "@/modules/profile/queries";

/**
 * Everything a visitor sees on a profile, cached per handle (the cache is cleared when the owner saves or deletes a card).
 * Null when there is no public profile with this handle.
 */
export async function getProfilePageData(handle: string) {
    "use cache";
    cacheTag(`profile:${handle}`);
    cacheLife({ stale: 30, revalidate: 60, expire: 3600 });

    const profile = await getPublicProfile(handle);
    if (!profile) return null;
    return { profile, cards: await getShowcaseRepository().getByHandle(handle) };
}
