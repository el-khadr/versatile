import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ShowcaseCard } from "@/components/showcase/showcase-card";
import { ShowcaseGridSkeleton } from "@/components/showcase/showcase-skeleton";
import { Avatar } from "@/components/ui/avatar";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { normalizeQuery, searchPeople } from "@/modules/profile/queries";
import { dbShowcaseRepository } from "@/modules/showcase/db-repository";
import { SKILL_SLUGS, skillSlugSchema } from "@/modules/skills/catalog";

type SearchParams = { searchParams: Promise<{ q?: string | string[]; skill?: string | string[] }> };

// Signed-in page: its content depends on the session, so the dev-only instant-navigation check (which renders without one) does not apply.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("Metadata");
    return { title: t("search") };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const CHIP =
    "inline-flex h-9 items-center rounded-[12px] px-3.5 text-xs font-medium select-none transition-colors duration-100";

async function Results({ query, skill }: { query: string; skill: ReturnType<typeof skillSlugSchema.parse> | null }) {
    // Database reads happen per request: stop the prerender here (it also keeps development validation renders quiet).
    await connection();
    const t = await getTranslations("Search");
    const ts = await getTranslations("Skills");
    const tp = await getTranslations("Showcase.publisher");

    if (!query && !skill) return <p className="text-sm text-neutral-500">{t("hint")}</p>;

    const [people, cards] = await Promise.all([
        searchPeople({ query, skill: skill ?? undefined }),
        dbShowcaseRepository.list({ query: query || undefined, skill: skill ?? undefined, limit: 12 }).then((page) => page.items),
    ]);
    if (people.length === 0 && cards.length === 0) return <p className="text-sm text-neutral-500">{t("noResults")}</p>;

    return (
        <div className="space-y-10">
            {people.length > 0 && (
                <section aria-labelledby="people-title">
                    <h2 id="people-title" className="mb-3 text-base font-semibold">
                        {t("people")}
                    </h2>
                    <ul className="space-y-2">
                        {people.map((person) => (
                            <li key={person.userId}>
                                <Link
                                    href={`/${person.handle}`}
                                    className="flex items-center gap-3 rounded-[16px] bg-neutral-800/50 px-4 py-3 transition-colors duration-100 hover:bg-neutral-800 light:bg-neutral-100 light:hover:bg-neutral-200/70"
                                >
                                    <Avatar name={person.displayName} avatarKey={person.avatarKey} size={44} />
                                    <span className="min-w-0 flex-1">
                                        <span className="flex min-w-0 items-center gap-1">
                                            <span dir="auto" className="truncate text-sm font-semibold">
                                                {person.displayName}
                                            </span>
                                            {person.badge && <VerificationBadge type={person.badge} size={15} />}
                                        </span>
                                        <span className="block truncate text-xs text-neutral-400 grayscale light:text-neutral-600">
                                            <bdi dir="ltr">@{person.handle}</bdi> · {tp(person.accountType === "business" ? "business" : "talent")}
                                            {person.accountType === "business"
                                                ? person.organization && <> · <bdi>{person.organization}</bdi></>
                                                : person.skill && ` · ${ts(person.skill)}`}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {cards.length > 0 && (
                <section aria-labelledby="cards-title">
                    <h2 id="cards-title" className="mb-3 text-base font-semibold">
                        {t("cards")}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {cards.map((card) => (
                            <ShowcaseCard key={card.id} card={card} />
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}

async function SearchContent({ searchParams }: SearchParams) {
    const params = await searchParams;
    const query = normalizeQuery(first(params.q));
    const parsedSkill = skillSlugSchema.safeParse(first(params.skill));
    const skill = parsedSkill.success ? parsedSkill.data : null;
    const [t, ts] = await Promise.all([getTranslations("Search"), getTranslations("Skills")]);

    const hrefFor = (slug: string | null) => {
        const next = new URLSearchParams();
        if (query) next.set("q", query);
        if (slug) next.set("skill", slug);
        const text = next.toString();
        return text ? `/search?${text}` : "/search";
    };

    return (
        <div className="mx-auto w-full max-w-3xl px-6 pt-10 pb-28 md:pb-12">
            <div className="mb-6 space-y-2">
                <h1 className="text-[1.5rem] leading-tight font-bold">{t("title")}</h1>
                <p className="text-sm text-neutral-400 grayscale light:text-neutral-600">{t("description")}</p>
            </div>

            <form action="/search" method="get" role="search" className="mb-5">
                {skill && <input type="hidden" name="skill" value={skill} />}
                <label htmlFor="search-query" className="sr-only">
                    {t("label")}
                </label>
                <div className="relative flex h-12 items-center rounded-[12px] border border-neutral-700/80 transition-colors duration-100 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:border-neutral-300 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40">
                    <Search size="1rem" strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute start-4 text-neutral-400 grayscale light:text-neutral-500" />
                    <input
                        id="search-query"
                        name="q"
                        type="search"
                        dir="auto"
                        defaultValue={query}
                        maxLength={60}
                        placeholder={t("placeholder")}
                        style={{ lineHeight: "1.125rem" }}
                        className="h-full w-full rounded-[12px] bg-transparent py-0 pr-4 pl-12 text-sm text-neutral-100 placeholder:text-neutral-500 placeholder:grayscale focus:outline-none rtl:pr-12 rtl:pl-4 rtl:text-right light:text-neutral-900"
                    />
                </div>
            </form>

            <nav aria-label={t("browse")} className="mb-8 flex flex-wrap gap-2">
                <Link
                    href={hrefFor(null)}
                    aria-current={!skill ? "true" : undefined}
                    className={`${CHIP} ${!skill ? "bg-neutral-700 text-neutral-100 light:bg-neutral-300 light:text-neutral-900" : "bg-neutral-800/50 text-neutral-300 hover:bg-neutral-800 light:bg-neutral-100 light:text-neutral-700 light:hover:bg-neutral-200"}`}
                >
                    {t("all")}
                </Link>
                {SKILL_SLUGS.map((slug) => (
                    <Link
                        key={slug}
                        href={hrefFor(slug)}
                        aria-current={skill === slug ? "true" : undefined}
                        className={`${CHIP} ${skill === slug ? "bg-neutral-700 text-neutral-100 light:bg-neutral-300 light:text-neutral-900" : "bg-neutral-800/50 text-neutral-300 hover:bg-neutral-800 light:bg-neutral-100 light:text-neutral-700 light:hover:bg-neutral-200"}`}
                    >
                        {ts(slug)}
                    </Link>
                ))}
            </nav>

            <Suspense key={`${query}|${skill}`} fallback={<ShowcaseGridSkeleton count={4} />}>
                <Results query={query} skill={skill} />
            </Suspense>
        </div>
    );
}

export default function SearchPage({ searchParams }: SearchParams) {
    return (
        <Suspense>
            <SearchContent searchParams={searchParams} />
        </Suspense>
    );
}
