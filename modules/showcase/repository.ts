import type { ListCardsParams, ShowcaseCard } from "./schema";

export type CardPage = {
    items: ShowcaseCard[];
    nextCursor: string | null;
};

/** Contract implemented by the mock now and by the database in M2. */
export interface ShowcaseRepository {
    list(params?: ListCardsParams): Promise<CardPage>;
    getByHandle(handle: string): Promise<ShowcaseCard[]>;
}
