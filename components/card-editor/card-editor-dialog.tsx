"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { CardEditorForm } from "@/components/card-editor/card-editor-form";
import type { CurrentUser } from "@/modules/identity/schema";
import type { ShowcaseCard } from "@/modules/showcase/schema";
import type { SkillSlug } from "@/modules/skills/catalog";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const SECONDARY_BUTTON =
    "inline-flex h-12 flex-1 items-center justify-center rounded-[12px] px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200 active:bg-neutral-700/60 light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900 light:active:bg-neutral-200/70";
const PRIMARY_BUTTON =
    "inline-flex h-12 flex-1 items-center justify-center rounded-[12px] bg-neutral-700 px-6 text-sm font-semibold leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:active:bg-neutral-500";

type CardEditorDialogProps = {
    user: CurrentUser;
    /** The card being changed; omit to create a new one. */
    card?: ShowcaseCard;
    onClose: () => void;
    onSaved: (result: { status: "draft" | "published"; created: boolean }) => void;
};

/**
 * Card popup (create or edit), built like the settings popup (native <dialog>: focus trap, inert page, Escape). It is mounted only
 * while open, so a new card always starts empty and a saved card leaves nothing behind. Closing with unsaved changes asks first.
 */
export function CardEditorDialog({ user, card, onClose, onSaved }: CardEditorDialogProps) {
    const t = useTranslations("Create");
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const [dirty, setDirty] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const skills: SkillSlug[] = [...(user.skill ? [user.skill] : []), ...user.secondarySkills];
    if (card && !skills.includes(card.skill.slug)) skills.push(card.skill.slug);
    const allowed = user.accountType === "talent" && skills.length > 0;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (!dialog.open) dialog.showModal();

        // Same as the settings popup: keep the page quiet while it is open and resume what was playing.
        const playing = Array.from(document.querySelectorAll("video")).filter((video) => !video.paused);
        playing.forEach((video) => video.pause());

        return () => {
            if (dialog.open) dialog.close();
            playing.forEach((video) => video.play().catch(() => {}));
        };
    }, []);

    function requestClose() {
        if (dirty) setConfirming(true);
        else onClose();
    }

    return (
        <motion.dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault(); // let the exit animation run
                if (confirming) setConfirming(false);
                else requestClose();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: FAST_EASE }}
            className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none items-center justify-center bg-transparent p-4 text-neutral-100 backdrop:bg-transparent open:flex light:text-neutral-900"
        >
            <div aria-hidden="true" onClick={requestClose} className="absolute inset-0 bg-black/60" />

            <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.14, ease: FAST_EASE }}
                className="relative z-10 flex h-[min(44rem,100%)] w-full max-w-xl flex-col overflow-hidden rounded-[24px] border border-neutral-800 bg-neutral-900 light:border-neutral-200 light:bg-white"
            >
                <header className="flex items-center justify-between gap-3 border-b border-neutral-800 px-5 py-4 light:border-neutral-200">
                    <h2 id={titleId} className="text-base font-semibold">
                        {!allowed ? t("unavailable.title") : card ? (card.status === "draft" ? t("editDraftTitle") : t("editTitle")) : t("title")}
                    </h2>
                    <button
                        type="button"
                        onClick={requestClose}
                        aria-label={t("close")}
                        title={t("close")}
                        className="inline-flex size-9 items-center justify-center rounded-[8px] text-neutral-400 transition-colors duration-100 hover:bg-neutral-800 hover:text-neutral-100 light:text-neutral-500 light:hover:bg-neutral-100 light:hover:text-neutral-900"
                    >
                        <X size={18} strokeWidth={1.85} aria-hidden="true" />
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto">
                    {allowed ? (
                        <CardEditorForm skills={skills} card={card} onDirtyChange={setDirty} onSaved={onSaved} />
                    ) : (
                        <p className="p-5 text-sm text-neutral-400 grayscale md:p-6 light:text-neutral-600">
                            {user.accountType === "talent" ? t("unavailable.noSkill") : t("unavailable.body")}
                        </p>
                    )}
                </div>

                {confirming && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 p-5">
                        <div
                            role="alertdialog"
                            aria-labelledby={`${titleId}-discard`}
                            aria-describedby={`${titleId}-discard-body`}
                            className="w-full max-w-sm rounded-[16px] border border-neutral-800 bg-neutral-900 p-5 light:border-neutral-200 light:bg-white"
                        >
                            <h3 id={`${titleId}-discard`} className="text-base font-semibold">
                                {t("discard.title")}
                            </h3>
                            <p id={`${titleId}-discard-body`} className="mt-1.5 text-sm text-neutral-400 grayscale light:text-neutral-600">
                                {t("discard.body")}
                            </p>
                            <div className="mt-5 flex gap-3">
                                <motion.button
                                    type="button"
                                    autoFocus
                                    onClick={() => setConfirming(false)}
                                    whileTap={{ scale: 0.985 }}
                                    transition={{ duration: 0.12, ease: FAST_EASE }}
                                    className={PRIMARY_BUTTON}
                                >
                                    {t("discard.keep")}
                                </motion.button>
                                <motion.button
                                    type="button"
                                    onClick={onClose}
                                    whileTap={{ scale: 0.985 }}
                                    transition={{ duration: 0.12, ease: FAST_EASE }}
                                    className={SECONDARY_BUTTON}
                                >
                                    {t("discard.confirm")}
                                </motion.button>
                            </div>
                        </div>
                    </div>
                )}
            </motion.div>
        </motion.dialog>
    );
}
