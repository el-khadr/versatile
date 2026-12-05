import { env } from "@/lib/env";
import { dbShowcaseRepository } from "@/modules/showcase/db-repository";
import { mockShowcaseRepository } from "@/modules/showcase/mock-repository";
import type { CardPage, ShowcaseRepository } from "@/modules/showcase/repository";

/** Development shows real posts first and fills the rest of the page with the bundled samples. */
const combined: ShowcaseRepository = {
    async list(params = {}) {
        const real = await dbShowcaseRepository.list(params);
        if (real.nextCursor) return real;
        const limit = params.limit ?? 12;
        if (real.items.length >= limit) return real;
        const samples = await mockShowcaseRepository.list({ ...params, cursor: undefined, limit: limit - real.items.length });
        const page: CardPage = { items: [...real.items, ...samples.items], nextCursor: null };
        return page;
    },
    async getByHandle(handle) {
        return [...(await dbShowcaseRepository.getByHandle(handle)), ...(await mockShowcaseRepository.getByHandle(handle))];
    },
    async getById(id) {
        return (await dbShowcaseRepository.getById(id)) ?? (await mockShowcaseRepository.getById(id));
    },
};

/**
 * Single place that picks the data implementation. DATA_SOURCE = "db" | "mock" | "both";
 * default: "db" in production, "both" in development.
 */
export function getShowcaseRepository(): ShowcaseRepository {
    const config = env();
    const source = config.DATA_SOURCE ?? (config.NODE_ENV === "production" ? "db" : "both");
    if (source === "mock") return mockShowcaseRepository;
    if (source === "db") return dbShowcaseRepository;
    return combined;
}
