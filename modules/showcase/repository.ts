import type { ListCardsParams, ShowcaseCard } from "./schema";

export type CardPage = {
    items: ShowcaseCard[];
    nextCursor: string | null;
};

/** Contract implemented by the mock now and by the database in M2. */
export interface ShowcaseRepository {
    list(params?: ListCardsParams): Promise<CardPage>;
    /** Published cards of a person, newest first. `includeDrafts` is for the author's own view only. */
    getByHandle(handle: string, options?: { includeDrafts?: boolean }): Promise<ShowcaseCard[]>;
    getById(id: string): Promise<ShowcaseCard | null>;
}
