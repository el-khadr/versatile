import Link from "next/link";
import { ImageIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { ProofPreview } from "@/components/showcase/proof-preview";
import { Avatar } from "@/components/ui/avatar";
import type { ShowcaseCard as ShowcaseCardData } from "@/modules/showcase/schema";

type ShowcaseCardProps = {
    card: ShowcaseCardData;
    /** Search results show who made it; a profile already says so. */
    showOwner?: boolean;
    /** Controls for the author (edit, delete), shown at the end of the footer. */
    actions?: React.ReactNode;
};

/**
 * Compact showcase card for grids (profiles, search): skill, headline, lead proof and, for the author, actions.
 * Presentational and server-renderable. Keep the layout in sync with showcase-skeleton.tsx.
 */
export function ShowcaseCard({ card, showOwner = true, actions }: ShowcaseCardProps) {
    const t = useTranslations("Showcase");
    const tp = useTranslations("Profile");
    const ts = useTranslations("Skills");
    const format = useFormatter();

    const [lead, ...rest] = card.proofs;
    const updated = format.dateTime(new Date(card.updatedAt), { dateStyle: "medium", timeZone: "UTC" });
    const titleId = `${card.id}-title`;

    return (
        <article aria-labelledby={titleId} className="flex h-full flex-col gap-4 rounded-[24px] bg-neutral-800/50 p-5 light:bg-neutral-100">
            {showOwner && (
                <header className="flex items-center gap-3">
                    <Avatar name={card.owner.displayName} avatarKey={card.owner.avatarKey} size={44} />
                    <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-center gap-1">
                            <Link
                                href={`/${card.owner.handle}`}
                                dir="auto"
                                className="truncate text-sm font-semibold text-neutral-100 hover:underline light:text-neutral-900"
                            >
                                {card.owner.displayName}
                            </Link>
                            {card.owner.badge && <VerificationBadge type={card.owner.badge} size={15} />}
                        </div>
                        <p className="truncate text-xs text-neutral-400 light:text-neutral-600">{t(`publisher.${card.owner.accountType}`)}</p>
                    </div>
                </header>
            )}

            <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex rounded-[8px] bg-neutral-700/60 px-2 py-1 text-[0.6875rem] font-medium leading-none text-neutral-200 light:bg-neutral-200 light:text-neutral-700">
                        {ts(card.skill.slug)}
                    </span>
                    {card.status === "draft" && (
                        <span className="inline-flex rounded-[8px] px-2 py-1 text-[0.6875rem] font-medium leading-none text-neutral-300 inset-ring-1 inset-ring-neutral-600 light:text-neutral-700 light:inset-ring-neutral-400">
                            {tp("draft")}
                        </span>
                    )}
                </div>
                <h2 id={titleId} dir="auto" className="text-[1.0625rem] font-semibold leading-snug text-neutral-100 light:text-neutral-900">
                    {card.headline || t("untitled")}
                </h2>
            </div>

            <div className="space-y-2">
                {lead ? (
                    <ProofPreview proof={lead} />
                ) : (
                    <div className="flex aspect-[16/10] w-full items-center justify-center rounded-[16px] bg-neutral-900/70 text-neutral-600 light:bg-white/80 light:text-neutral-400">
                        <ImageIcon size={28} strokeWidth={1.5} aria-hidden="true" />
                    </div>
                )}
                {rest.length > 0 && <p className="text-xs text-neutral-400 light:text-neutral-600">{t("moreProofs", { count: rest.length })}</p>}
            </div>

            <footer className="mt-auto flex min-h-9 items-center justify-between gap-3 pt-1">
                <span className="text-xs text-neutral-500 light:text-neutral-500">{t("updated", { date: updated })}</span>
                {actions}
            </footer>
        </article>
    );
}
