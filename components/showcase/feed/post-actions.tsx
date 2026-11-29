"use client";

import { motion } from "motion/react";
import { Bookmark, Coffee, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { ACTIONS_POSITION } from "@/components/showcase/feed/layout";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const BASE = "inline-flex size-12 items-center justify-center rounded-[12px] select-none transition-colors duration-100";

// Same look as the gray primary button of the auth screens
const PRIMARY = `${BASE} bg-neutral-700 text-neutral-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:active:bg-neutral-500`;

// Same look as "Continue with third-party": transparent. On mobile the actions sit over the video, so they get a
// translucent surface there to stay readable.
const GHOST = `${BASE} bg-black/45 text-white disabled:opacity-60 md:bg-transparent md:text-neutral-300 md:hover:bg-neutral-800/60 md:hover:text-neutral-200 md:active:bg-neutral-700/60 md:light:text-neutral-700 md:light:hover:bg-neutral-100 md:light:hover:text-neutral-900 md:light:active:bg-neutral-200/70`;

/** Side actions of a post. Wired in M5 (invitations, saved items, sharing). */
export function PostActions({ openToCoffee }: { openToCoffee: boolean }) {
    const t = useTranslations("Showcase");

    return (
        <div className={ACTIONS_POSITION}>
            {openToCoffee && (
                <motion.button
                    type="button"
                    aria-label={t("inviteCoffee")}
                    title={t("inviteCoffee")}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={PRIMARY}
                >
                    <Coffee size={20} strokeWidth={1.85} aria-hidden="true" />
                </motion.button>
            )}
            <button type="button" disabled aria-label={t("save")} title={t("save")} className={GHOST}>
                <Bookmark size={20} strokeWidth={1.85} aria-hidden="true" />
            </button>
            <button type="button" disabled aria-label={t("share")} title={t("share")} className={GHOST}>
                <Share2 size={20} strokeWidth={1.85} aria-hidden="true" />
            </button>
        </div>
    );
}
