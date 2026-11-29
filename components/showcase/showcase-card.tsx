import { Coffee } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { ProofPreview } from "@/components/showcase/proof-preview";
import { Avatar } from "@/components/ui/avatar";
import type { ShowcaseCard as ShowcaseCardData } from "@/modules/showcase/schema";

/**
 * Unified Showcase Card: owner, skill, headline, lead proof and a coffee call to action.
 * Presentational and server-renderable. The coffee action is wired in M5.
 * Keep the layout in sync with showcase-skeleton.tsx.
 */
export function ShowcaseCard({ card }: { card: ShowcaseCardData }) {
    const t = useTranslations("Showcase");
    const ts = useTranslations("Skills");
    const format = useFormatter();

    const [lead, ...rest] = card.proofs;
    const updated = format.dateTime(new Date(card.updatedAt), {
        dateStyle: "medium",
        timeZone: "UTC",
    });
    const titleId = `${card.id}-title`;

    return (
        <article
            aria-labelledby={titleId}
            className="flex h-full flex-col gap-4 rounded-[24px] bg-neutral-800/50 p-5 light:bg-neutral-100"
        >
            <header className="flex items-center gap-3">
                <Avatar name={card.owner.displayName} avatarKey={card.owner.avatarKey} size={44} />
                <div className="min-w-0 flex-1">
                    <p dir="auto" className="truncate text-sm font-semibold text-neutral-100 light:text-neutral-900">
                        {card.owner.displayName}
                    </p>
                    <p className="truncate text-xs text-neutral-400 light:text-neutral-600">
                        <bdi dir="ltr">@{card.owner.handle}</bdi>
                    </p>
                </div>
            </header>

            <div className="space-y-2">
                <span dir="auto" className="inline-flex rounded-[8px] bg-neutral-700/60 px-2 py-1 text-[0.6875rem] font-medium leading-none text-neutral-200 light:bg-neutral-200 light:text-neutral-700">
                    {ts(card.skill.slug)}
                </span>
                <h2
                    id={titleId}
                    dir="auto"
                    className="text-[1.0625rem] font-semibold leading-snug text-neutral-100 light:text-neutral-900"
                >
                    {card.headline}
                </h2>
            </div>

            <div className="space-y-2">
                <ProofPreview proof={lead} />
                {rest.length > 0 && (
                    <p className="text-xs text-neutral-400 light:text-neutral-600">
                        {t("moreProofs", { count: rest.length })}
                    </p>
                )}
            </div>

            <footer className="mt-auto flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-neutral-500 light:text-neutral-500">
                    {t("updated", { date: updated })}
                </span>
                {card.openToCoffee && (
                    <button
                        type="button"
                        disabled
                        className="inline-flex h-9 items-center gap-1.5 rounded-[12px] bg-neutral-700 px-3 text-xs font-medium text-neutral-100 select-none disabled:opacity-60 light:bg-neutral-300 light:text-neutral-900"
                    >
                        <Coffee size={14} strokeWidth={2} aria-hidden="true" />
                        {t("inviteCoffee")}
                    </button>
                )}
            </footer>
        </article>
    );
}
