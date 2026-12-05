"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { FeedProvider } from "@/components/showcase/feed/feed-context";
import { FEED_HEIGHT } from "@/components/showcase/feed/layout";
import { ShowcasePost } from "@/components/showcase/feed/showcase-post";
import type { Role, ShowcaseCard } from "@/modules/showcase/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

// Same look as "Continue with third-party" in the auth screens: transparent, subtle hover
const STEP_BUTTON =
    "inline-flex size-12 items-center justify-center rounded-[12px] bg-transparent text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200 active:bg-neutral-700/60 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900 light:active:bg-neutral-200/70 light:disabled:hover:bg-transparent";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
}

/**
 * Vertical snap feed (ARIA "feed" pattern). Tracks the post in view so only that one plays,
 * and supports ArrowUp/ArrowDown/PageUp/PageDown between posts.
 */
type FeedProps = {
    items: ShowcaseCard[];
    viewer: { id: string; accountType: Role };
    likedIds: string[];
    invitedIds: string[];
};

export function Feed({ items, viewer, likedIds, invitedIds }: FeedProps) {
    const t = useTranslations("Feed");
    const siteTitle = useTranslations("Metadata")("siteTitle");
    const scrollerRef = useRef<HTMLDivElement>(null);
    const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);
    const [muted, setMuted] = useState(true);
    const reducedMotion = useSyncExternalStore(
        subscribeReducedMotion,
        () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
        () => false,
    );

    useEffect(() => {
        const root = scrollerRef.current;
        if (!root) return;
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) setActiveId((entry.target as HTMLElement).dataset.postId ?? null);
                }
            },
            { root, threshold: 0.6 },
        );
        root.querySelectorAll<HTMLElement>("[data-post-id]").forEach((post) => observer.observe(post));
        return () => observer.disconnect();
    }, [items]);

    // Pause everything when the tab is hidden; the active video resumes through its own effect on return.
    useEffect(() => {
        function handleVisibility() {
            if (document.hidden) document.querySelectorAll("video").forEach((video) => video.pause());
        }
        document.addEventListener("visibilitychange", handleVisibility);
        return () => document.removeEventListener("visibilitychange", handleVisibility);
    }, []);

    const activeIndex = items.findIndex((card) => card.id === activeId);

    // Browser tab title follows the post in view: "Versatile (post title)"
    useEffect(() => {
        const card = items[activeIndex];
        if (card) document.title = `${siteTitle} (${card.headline})`;
    }, [items, activeIndex, siteTitle]);

    function move(delta: number) {
        const root = scrollerRef.current;
        if (!root) return;
        const posts = Array.from(root.querySelectorAll<HTMLElement>("[data-post-id]"));
        const current = posts.findIndex((post) => post.dataset.postId === activeId);
        const target = posts[Math.min(posts.length - 1, Math.max(0, current + delta))];
        if (!target) return;
        target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        target.focus({ preventScroll: true });
    }

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if ((event.target as HTMLElement).closest("input, textarea, select")) return;
        if (event.key === "ArrowDown" || event.key === "PageDown") {
            event.preventDefault();
            move(1);
        } else if (event.key === "ArrowUp" || event.key === "PageUp") {
            event.preventDefault();
            move(-1);
        }
    }

    return (
        <FeedProvider value={{ muted, setMuted, reducedMotion }}>
            <div className="relative">
            <div
                ref={scrollerRef}
                role="feed"
                tabIndex={-1}
                aria-label={t("label")}
                onKeyDown={handleKeyDown}
                className={`${FEED_HEIGHT} outline-none snap-y snap-mandatory overflow-y-auto overscroll-contain scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden`}
            >
                {items.map((card, index) => (
                    <ShowcasePost
                        key={card.id}
                        card={card}
                        viewer={viewer}
                        liked={likedIds.includes(card.id)}
                        invited={invitedIds.includes(card.id)}
                        index={index}
                        total={items.length}
                        active={card.id === activeId}
                    />
                ))}
            </div>

            {/* Previous / next post (desktop; touch uses swipe) */}
            <div className="absolute end-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 md:flex">
                <motion.button
                    type="button"
                    onClick={() => move(-1)}
                    disabled={activeIndex <= 0}
                    aria-label={t("previous")}
                    title={t("previous")}
                    whileTap={{ scale: 0.94 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={STEP_BUTTON}
                >
                    <ChevronUp size={22} strokeWidth={1.85} aria-hidden="true" />
                </motion.button>
                <motion.button
                    type="button"
                    onClick={() => move(1)}
                    disabled={activeIndex >= items.length - 1}
                    aria-label={t("next")}
                    title={t("next")}
                    whileTap={{ scale: 0.94 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={STEP_BUTTON}
                >
                    <ChevronDown size={22} strokeWidth={1.85} aria-hidden="true" />
                </motion.button>
            </div>
            </div>
        </FeedProvider>
    );
}
