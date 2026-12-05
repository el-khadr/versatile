"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Bookmark, Check, Coffee, Heart, Share2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { ACTIONS_POSITION } from "@/components/showcase/feed/layout";
import { inviteCoffeeAction, setLikeAction } from "@/modules/engagement/actions";
import { deleteCardAction } from "@/modules/showcase/actions";
import { visibleActions } from "@/modules/engagement/policy";
import type { Role } from "@/modules/showcase/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const BASE = "inline-flex size-12 items-center justify-center rounded-[12px] select-none transition-colors duration-100";

// Same look as the gray primary button of the auth screens
const PRIMARY = `${BASE} bg-neutral-700 text-neutral-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 disabled:opacity-60 disabled:hover:bg-neutral-700 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:active:bg-neutral-500 light:disabled:hover:bg-neutral-300`;

// Same look as "Continue with third-party": transparent. On mobile the actions sit over the video, so they get a
// translucent surface there to stay readable.
const GHOST = `${BASE} bg-black/45 text-white disabled:opacity-60 md:bg-transparent md:text-neutral-300 md:hover:bg-neutral-800/60 md:hover:text-neutral-200 md:active:bg-neutral-700/60 md:light:text-neutral-700 md:light:hover:bg-neutral-100 md:light:hover:text-neutral-900 md:light:active:bg-neutral-200/70`;

type PostActionsProps = {
    cardId: string;
    ownerId: string;
    openToCoffee: boolean;
    viewer: { id: string; accountType: Role };
    liked: boolean;
    invited: boolean;
};

const ERROR_KEY: Record<string, "rateLimited" | "forbidden" | "generic"> = {
    not_found: "generic",
    rate_limited: "rateLimited",
    role: "forbidden",
    own_card: "forbidden",
    closed: "forbidden",
    unverified: "forbidden",
};

/** Side actions of a post: like (viewer, talent), coffee invitation (business), save and share (placeholders). */
export function PostActions({ cardId, ownerId, openToCoffee, viewer, liked: initialLiked, invited: initialInvited }: PostActionsProps) {
    const t = useTranslations("Showcase");
    const [liked, setLiked] = useState(initialLiked);
    const [invited, setInvited] = useState(initialInvited);
    const [notice, setNotice] = useState<string | null>(null);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const router = useRouter();
    const [pending, startTransition] = useTransition();

    const visible = visibleActions(viewer.accountType, viewer.id === ownerId);

    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(timer);
    }, [notice]);

    useEffect(() => {
        if (!confirmingDelete) return;
        const timer = setTimeout(() => setConfirmingDelete(false), 4000);
        return () => clearTimeout(timer);
    }, [confirmingDelete]);

    function deletePost() {
        if (pending) return;
        if (!confirmingDelete) return setConfirmingDelete(true);
        setConfirmingDelete(false);
        startTransition(async () => {
            const result = await deleteCardAction(cardId);
            if (result.ok) return router.refresh();
            fail(result.error);
        });
    }

    function fail(error: string) {
        setNotice(t(`errors.${ERROR_KEY[error] ?? "generic"}`));
    }

    function toggleLike() {
        if (pending) return;
        const next = !liked;
        setLiked(next);
        startTransition(async () => {
            const result = await setLikeAction(cardId, next);
            if (!result.ok) {
                setLiked(!next);
                fail(result.error);
            }
        });
    }

    function inviteCoffee() {
        if (pending || invited) return;
        setInvited(true);
        startTransition(async () => {
            const result = await inviteCoffeeAction(cardId);
            if (!result.ok) {
                setInvited(false);
                fail(result.error);
            }
        });
    }

    return (
        <div className={ACTIONS_POSITION}>
            {notice && (
                <p
                    role="status"
                    className="absolute bottom-full mb-3 w-max max-w-44 rounded-[8px] bg-neutral-800 px-2.5 py-1.5 text-xs text-neutral-100 end-0 md:end-auto md:start-0 light:bg-neutral-200 light:text-neutral-900"
                >
                    {notice}
                </p>
            )}
            {visible.coffee && openToCoffee && (
                <motion.button
                    type="button"
                    onClick={inviteCoffee}
                    disabled={invited}
                    aria-label={invited ? t("invitationSent") : t("inviteCoffee")}
                    title={invited ? t("invitationSent") : t("inviteCoffee")}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={PRIMARY}
                >
                    <Coffee size={20} strokeWidth={1.85} aria-hidden="true" />
                </motion.button>
            )}
            {visible.like && (
                <motion.button
                    type="button"
                    onClick={toggleLike}
                    aria-pressed={liked}
                    aria-label={liked ? t("unlike") : t("like")}
                    title={liked ? t("unlike") : t("like")}
                    whileTap={{ scale: 0.92 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={`${GHOST} ${liked ? "md:text-neutral-100 md:light:text-neutral-900" : ""}`}
                >
                    <Heart size={20} strokeWidth={1.85} aria-hidden="true" fill={liked ? "currentColor" : "none"} />
                </motion.button>
            )}
            {visible.delete && (
                <motion.button
                    type="button"
                    onClick={deletePost}
                    aria-label={confirmingDelete ? t("deleteConfirm") : t("delete")}
                    title={confirmingDelete ? t("deleteConfirm") : t("delete")}
                    whileTap={{ scale: 0.92 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    className={confirmingDelete ? PRIMARY : GHOST}
                >
                    {confirmingDelete ? <Check size={20} strokeWidth={1.85} aria-hidden="true" /> : <Trash2 size={20} strokeWidth={1.85} aria-hidden="true" />}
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
