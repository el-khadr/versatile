import { mockShowcaseRepository } from "@/modules/showcase/mock-repository";
import type { ShowcaseRepository } from "@/modules/showcase/repository";

/**
 * Single place that picks the data implementation.
 * Identity is real (modules/identity, Postgres). Showcase content stays on the mock repository until
 * posts can be created (M3/M4); then `DATA_SOURCE=db` switches it here without touching callers.
 */
export function getShowcaseRepository(): ShowcaseRepository {
    return mockShowcaseRepository;
}
