"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useFeed } from "@/components/showcase/feed/feed-context";
import { POST_FRAME, POST_SECTION } from "@/components/showcase/feed/layout";
import { PostActions } from "@/components/showcase/feed/post-actions";
import { MuteButton } from "@/components/showcase/feed/media-slides";
import { ProofSlide } from "@/components/showcase/feed/proof-slide";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { SlideRing } from "@/components/showcase/feed/slide-ring";
import { SkillBadge } from "@/components/skills/skill-badge";
import { Avatar } from "@/components/ui/avatar";
import type { Role, ShowcaseCard } from "@/modules/showcase/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const SLIDE_ARROW =
    "pointer-events-auto hidden size-8 items-center justify-center rounded-full select-none transition-colors duration-100 disabled:opacity-35 md:inline-flex";
const ARROW_MEDIA = "bg-black/45 text-white hover:bg-black/60 disabled:hover:bg-black/45";
const ARROW_FLAT =
    "bg-neutral-700 text-neutral-100 hover:bg-neutral-600 disabled:hover:bg-neutral-700 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:disabled:hover:bg-neutral-300";

type ShowcasePostProps = {
    card: ShowcaseCard;
    viewer: { id: string; accountType: Role };
    liked: boolean;
    invited: boolean;
    index: number;
    total: number;
    /** True while this post is the one in view (drives autoplay) */
    active: boolean;
};

/**
 * One full-height post of the explore feed (Reels-style).
 * Proofs are horizontal slides (image, video, audio, link, update); the owner, headline and actions overlay them.
 * Slides move by swipe, by the side arrows, or with ArrowLeft/ArrowRight.
 */
export function ShowcasePost({ card, viewer, liked, invited, index, total, active }: ShowcasePostProps) {
    const t = useTranslations("Showcase");
    const format = useFormatter();
    const { reducedMotion } = useFeed();
    const trackRef = useRef<HTMLDivElement>(null);
    const [slide, setSlide] = useState(0);

    const count = card.proofs.length;
    const kind = card.proofs[Math.min(slide, count - 1)]?.kind;
    const overMedia = kind === "image" || kind === "video";
    const isVideo = kind === "video";
    const titleId = `${card.id}-title`;
    const updated = format.dateTime(new Date(card.updatedAt), { dateStyle: "medium", timeZone: "UTC" });

    function handleScroll() {
        const track = trackRef.current;
        if (!track || track.clientWidth === 0) return;
        // scrollLeft is negative in RTL, so use its magnitude
        setSlide(Math.round(Math.abs(track.scrollLeft) / track.clientWidth));
    }

    function goTo(target: number) {
        const track = trackRef.current;
        if (!track) return;
        const clamped = Math.min(count - 1, Math.max(0, target));
        const sign = getComputedStyle(track).direction === "rtl" ? -1 : 1;
        track.scrollTo({ left: sign * clamped * track.clientWidth, behavior: reducedMotion ? "auto" : "smooth" });
    }

    function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (count < 2 || (event.target as HTMLElement).closest("input")) return;
        const rtl = trackRef.current ? getComputedStyle(trackRef.current).direction === "rtl" : false;
        // Arrows are visual: toward the right is "next" in LTR and "previous" in RTL
        if (event.key === "ArrowRight") {
            event.preventDefault();
            goTo(slide + (rtl ? -1 : 1));
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            goTo(slide + (rtl ? 1 : -1));
        }
    }

    return (
        <article
            tabIndex={0}
            data-post-id={card.id}
            aria-labelledby={titleId}
            aria-posinset={index + 1}
            aria-setsize={total}
            onKeyDown={handleKeyDown}
            className={`${POST_SECTION} group outline-none`}
        >
            <div className={`${POST_FRAME} outline-0 group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-white/80 md:rounded-[24px]`}>
                {/* isolate + own layer + clip-path keep the rounded clip anti-aliased over video/scroll layers */}
                <div className="absolute inset-0 isolate overflow-hidden bg-neutral-900 light:bg-neutral-100 [transform:translateZ(0)] md:rounded-[24px] md:[clip-path:inset(0_round_24px)]">
                    <div
                        ref={trackRef}
                        onScroll={handleScroll}
                        tabIndex={-1}
                        className="flex h-full snap-x snap-mandatory overflow-x-auto outline-none overscroll-x-contain rounded-[inherit] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {card.proofs.map((proof, i) => (
                            <div
                                key={proof.id}
                                role="group"
                                aria-roledescription="slide"
                                aria-label={t("slide", { current: i + 1, total: count })}
                                className="relative h-full w-full shrink-0 snap-center"
                            >
                                <ProofSlide proof={proof} active={active && slide === i} />
                            </div>
                        ))}
                    </div>

                    {(count > 1 || isVideo) && (
                        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-end">
                            {count > 1 ? (
                                <div className="flex items-center gap-2">
                                    <motion.button
                                        type="button"
                                        onClick={() => goTo(slide - 1)}
                                        disabled={slide === 0}
                                        aria-label={t("previousProof")}
                                        title={t("previousProof")}
                                        whileTap={{ scale: 0.94 }}
                                        transition={{ duration: 0.12, ease: FAST_EASE }}
                                        className={`${SLIDE_ARROW} ${overMedia ? ARROW_MEDIA : ARROW_FLAT}`}
                                    >
                                        <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" className="rtl:-scale-x-100" />
                                    </motion.button>
                                    <SlideRing count={count} current={slide} media={overMedia}>
                                        {isVideo && <MuteButton inRing />}
                                    </SlideRing>
                                    <motion.button
                                        type="button"
                                        onClick={() => goTo(slide + 1)}
                                        disabled={slide === count - 1}
                                        aria-label={t("nextProof")}
                                        title={t("nextProof")}
                                        whileTap={{ scale: 0.94 }}
                                        transition={{ duration: 0.12, ease: FAST_EASE }}
                                        className={`${SLIDE_ARROW} ${overMedia ? ARROW_MEDIA : ARROW_FLAT}`}
                                    >
                                        <ChevronRight size={16} strokeWidth={2} aria-hidden="true" className="rtl:-scale-x-100" />
                                    </motion.button>
                                </div>
                            ) : (
                                <MuteButton />
                            )}
                        </div>
                    )}

                    <div
                        className={`pointer-events-none absolute inset-x-0 bottom-0 px-4 pt-20 pb-5 pe-16 md:pe-4 ${
                            overMedia
                                ? "bg-linear-to-t from-black/80 via-black/40 to-transparent text-white"
                                : "text-neutral-100 light:text-neutral-900"
                        }`}
                    >
                        <div className="flex items-center gap-2.5">
                            <span className="relative inline-flex shrink-0">
                                <Avatar name={card.owner.displayName} avatarKey={card.owner.avatarKey} size={36} />
                                <SkillBadge slug={card.skill.slug} className="absolute -bottom-0.5 -end-0.5" />
                            </span>
                            <div className="min-w-0">
                                <div className="flex min-w-0 items-center gap-1">
                                    <p dir="auto" className="truncate text-sm font-semibold">
                                        {card.owner.displayName}
                                    </p>
                                    {card.owner.badge && (
                                        <VerificationBadge
                                            type={card.owner.badge}
                                            size={15}
                                            className={overMedia ? "text-white/80" : undefined}
                                        />
                                    )}
                                </div>
                                <p className={`truncate text-xs ${overMedia ? "text-white/70" : "text-neutral-400 light:text-neutral-600"}`}>
                                    {t(`publisher.${card.owner.accountType}`)}
                                </p>
                            </div>
                        </div>
                        <h2 id={titleId} dir="auto" className="mt-3 line-clamp-2 text-[0.9375rem] leading-snug font-semibold">
                            {card.headline}
                        </h2>
                        <p className={`mt-1 text-xs ${overMedia ? "text-white/60" : "text-neutral-400 light:text-neutral-600"}`}>
                            {updated} · {t("proofCount", { count })}
                        </p>
                    </div>
                </div>

                <PostActions
                    cardId={card.id}
                    ownerId={card.owner.id}
                    openToCoffee={card.openToCoffee}
                    viewer={viewer}
                    liked={liked}
                    invited={invited}
                />
            </div>
        </article>
    );
}
