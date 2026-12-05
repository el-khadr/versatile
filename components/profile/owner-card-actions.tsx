"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCardEditor } from "@/components/card-editor/card-editor-provider";
import { deleteCardAction } from "@/modules/showcase/actions";
import type { ShowcaseCard } from "@/modules/showcase/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;
const BUTTON =
    "inline-flex h-9 items-center gap-1.5 rounded-[12px] px-3 text-xs font-medium select-none transition-colors duration-100 disabled:opacity-60";

/** Edit and delete for the author of a card (delete needs a second press). */
export function OwnerCardActions({ card }: { card: ShowcaseCard }) {
    const t = useTranslations("Profile");
    const editor = useCardEditor();
    const router = useRouter();
    const [confirming, setConfirming] = useState(false);
    const [pending, startTransition] = useTransition();

    useEffect(() => {
        if (!confirming) return;
        const timer = setTimeout(() => setConfirming(false), 4000);
        return () => clearTimeout(timer);
    }, [confirming]);

    function remove() {
        if (pending) return;
        if (!confirming) return setConfirming(true);
        setConfirming(false);
        startTransition(async () => {
            const result = await deleteCardAction(card.id);
            if (result.ok) router.refresh();
        });
    }

    return (
        <div className="flex items-center gap-1.5">
            <motion.button
                type="button"
                onClick={() => editor.openEdit(card)}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                className={`${BUTTON} bg-neutral-700 text-neutral-100 hover:bg-neutral-600 hover:text-white light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400`}
            >
                <Pencil size={14} strokeWidth={2} aria-hidden="true" />
                {t("edit")}
            </motion.button>
            <motion.button
                type="button"
                onClick={remove}
                disabled={pending}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                className={`${BUTTON} ${
                    confirming
                        ? "bg-neutral-700 text-neutral-100 hover:bg-neutral-600 light:bg-neutral-300 light:text-neutral-900"
                        : "text-neutral-300 hover:bg-neutral-800/60 hover:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-200/70 light:hover:text-neutral-900"
                }`}
            >
                <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                {confirming ? t("deleteConfirm") : t("delete")}
            </motion.button>
        </div>
    );
}
