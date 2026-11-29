import { getCurrentUser as getMockCurrentUser } from "@/modules/identity/mock-session";
import { mockShowcaseRepository } from "@/modules/showcase/mock-repository";
import type { ShowcaseRepository } from "@/modules/showcase/repository";

/**
 * Single place that picks the data implementation.
 * M2 adds `DATA_SOURCE=db` here; callers never change.
 */
export function getShowcaseRepository(): ShowcaseRepository {
    return mockShowcaseRepository;
}

export function getCurrentUser() {
    return getMockCurrentUser();
}
