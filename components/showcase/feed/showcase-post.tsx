"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useFeed } from "@/components/showcase/feed/feed-context";
import { POST_FRAME, POST_SECTION } from "@/components/showcase/feed/layout";
import { PostActions } from "@/components/showcase/feed/post-actions";
import { ProofSlide } from "@/components/showcase/feed/proof-slide";
import { SkillBadge } from "@/components/skills/skill-badge";
import { Avatar } from "@/components/ui/avatar";
import type { ShowcaseCard } from "@/modules/showcase/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

// Arrows sit on the media, so they use a translucent dark surface (readable on any proof)
const SLIDE_ARROW =
    "absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-[12px] bg-black/45 text-white select-none transition-colors duration-100 hover:bg-black/60 md:inline-flex";

type ShowcasePostProps = {
    card: ShowcaseCard;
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
export function ShowcasePost({ card, index, total, active }: ShowcasePostProps) {
    const t = useTranslations("Showcase");
    const format = useFormatter();
    const { reducedMotion } = useFeed();
    const trackRef = useRef<HTMLDivElement>(null);
    const [slide, setSlide] = useState(0);

    const count = card.proofs.length;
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
            className={`${POST_SECTION} outline-none`}
        >
            <div className={POST_FRAME}>
                {/* isolate + own layer + clip-path keep the rounded clip anti-aliased over video/scroll layers */}
                <div className="absolute inset-0 isolate overflow-hidden bg-neutral-950 [transform:translateZ(0)] md:rounded-[24px] md:[clip-path:inset(0_round_24px)]">
                    <div
                        ref={trackRef}
                        onScroll={handleScroll}
                        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[inherit] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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

                    {count > 1 && (
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-3 flex gap-1">
                            {card.proofs.map((proof, i) => (
                                <span
                                    key={proof.id}
                                    className={`h-0.5 flex-1 rounded-full ${i === slide ? "bg-white" : "bg-white/35"}`}
                                />
                            ))}
                        </div>
                    )}

                    {/* Previous / next proof: start and end sides, so they flip in RTL */}
                    {slide > 0 && (
                        <motion.button
                            type="button"
                            onClick={() => goTo(slide - 1)}
                            aria-label={t("previousProof")}
                            title={t("previousProof")}
                            whileTap={{ scale: 0.96 }}
                            transition={{ duration: 0.12, ease: FAST_EASE }}
                            className={`${SLIDE_ARROW} start-3`}
                        >
                            <ChevronLeft size={20} strokeWidth={1.85} aria-hidden="true" className="rtl:-scale-x-100" />
                        </motion.button>
                    )}
                    {slide < count - 1 && (
                        <motion.button
                            type="button"
                            onClick={() => goTo(slide + 1)}
                            aria-label={t("nextProof")}
                            title={t("nextProof")}
                            whileTap={{ scale: 0.96 }}
                            transition={{ duration: 0.12, ease: FAST_EASE }}
                            className={`${SLIDE_ARROW} end-3`}
                        >
                            <ChevronRight size={20} strokeWidth={1.85} aria-hidden="true" className="rtl:-scale-x-100" />
                        </motion.button>
                    )}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 via-black/40 to-transparent px-4 pt-20 pb-5 pe-16 text-white md:pe-4">
                        <div className="flex items-center gap-2.5">
                            <span className="relative inline-flex shrink-0">
                                <Avatar name={card.owner.displayName} avatarKey={card.owner.avatarKey} size={36} />
                                <SkillBadge slug={card.skill.slug} className="absolute -bottom-0.5 -end-0.5" />
                            </span>
                            <div className="min-w-0">
                                <p dir="auto" className="truncate text-sm font-semibold">
                                    {card.owner.displayName}
                                </p>
                                <p className="truncate text-xs text-white/70">
                                    <bdi dir="ltr">@{card.owner.handle}</bdi>
                                </p>
                            </div>
                        </div>
                        <h2 id={titleId} dir="auto" className="mt-3 line-clamp-2 text-[0.9375rem] leading-snug font-semibold">
                            {card.headline}
                        </h2>
                        <p className="mt-1 text-xs text-white/60">
                            {updated} · {t("proofCount", { count })}
                        </p>
                    </div>
                </div>

                <PostActions openToCoffee={card.openToCoffee} />
            </div>
        </article>
    );
}
