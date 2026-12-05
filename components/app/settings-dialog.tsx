"use client";

import { useEffect, useId, useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    AccessibilityPanel,
    AccountPanel,
    AppearancePanel,
    LanguagePanel,
    PrivacyPanel,
} from "@/components/app/settings-panels";
import {
    AccessibilityIcon,
    GlobeIcon,
    PaletteIcon,
    ShieldCheckIcon,
    UserIcon,
    type NavIconProps,
} from "@/components/ui/nav-icons";
import type { CurrentUser } from "@/modules/identity/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const TABS: { key: "account" | "appearance" | "language" | "accessibility" | "privacy"; icon: ComponentType<NavIconProps> }[] = [
    { key: "account", icon: UserIcon },
    { key: "appearance", icon: PaletteIcon },
    { key: "language", icon: GlobeIcon },
    { key: "accessibility", icon: AccessibilityIcon },
    { key: "privacy", icon: ShieldCheckIcon },
];

type TabKey = (typeof TABS)[number]["key"];

/**
 * Settings popup: account, appearance, accessibility and privacy in one place.
 * Native <dialog> gives the focus trap, inert background and Escape for free;
 * it is mounted inside <AnimatePresence> so it can animate out.
 */
export function SettingsDialog({ user, onClose }: { user: CurrentUser; onClose: () => void }) {
    const t = useTranslations("Settings");
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const [tab, setTab] = useState<TabKey>("account");

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (!dialog.open) dialog.showModal();

        // Keep the page quiet while the popup is open: a playing video behind it is re-composited every frame
        // and makes the popup feel heavy. Resume exactly what was playing when it closes.
        const playing = Array.from(document.querySelectorAll("video")).filter((video) => !video.paused);
        playing.forEach((video) => video.pause());

        return () => {
            if (dialog.open) dialog.close();
            playing.forEach((video) => video.play().catch(() => {}));
        };
    }, []);

    function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        const forward = ["ArrowDown", rtl ? "ArrowLeft" : "ArrowRight"];
        const backward = ["ArrowUp", rtl ? "ArrowRight" : "ArrowLeft"];
        const index = TABS.findIndex((item) => item.key === tab);
        let next = index;
        if (forward.includes(event.key)) next = (index + 1) % TABS.length;
        else if (backward.includes(event.key)) next = (index - 1 + TABS.length) % TABS.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = TABS.length - 1;
        else return;
        event.preventDefault();
        setTab(TABS[next].key);
        event.currentTarget.querySelector<HTMLElement>(`[data-tab="${TABS[next].key}"]`)?.focus();
    }

    return (
        <motion.dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault(); // let the exit animation run
                onClose();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: FAST_EASE }}
            className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none items-center justify-center bg-transparent p-4 text-neutral-100 backdrop:bg-transparent open:flex light:text-neutral-900"
        >
            <div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-black/60" />

            <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.14, ease: FAST_EASE }}
                className="relative z-10 flex h-[min(36rem,100%)] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-neutral-800 bg-neutral-900 light:border-neutral-200 light:bg-white"
            >
                <header className="flex items-center justify-between gap-3 border-b border-neutral-800 px-5 py-4 light:border-neutral-200">
                    <h2 id={titleId} className="text-base font-semibold">
                        {t("title")}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t("close")}
                        title={t("close")}
                        className="inline-flex size-9 items-center justify-center rounded-[8px] text-neutral-400 transition-colors duration-100 hover:bg-neutral-800 hover:text-neutral-100 light:text-neutral-500 light:hover:bg-neutral-100 light:hover:text-neutral-900"
                    >
                        <X size={18} strokeWidth={1.85} aria-hidden="true" />
                    </button>
                </header>

                <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                    <div
                        role="tablist"
                        aria-label={t("tabsLabel")}
                        aria-orientation="vertical"
                        onKeyDown={handleTabKeyDown}
                        className="flex shrink-0 gap-1 overflow-x-auto border-b border-neutral-800 p-2 [scrollbar-width:none] md:w-56 md:flex-col md:overflow-visible md:border-e md:border-b-0 md:p-3 light:border-neutral-200"
                    >
                        {TABS.map(({ key, icon: Icon }) => {
                            const selected = tab === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    role="tab"
                                    id={`${titleId}-tab-${key}`}
                                    data-tab={key}
                                    aria-selected={selected}
                                    aria-controls={`${titleId}-panel`}
                                    tabIndex={selected ? 0 : -1}
                                    onClick={() => setTab(key)}
                                    className={`inline-flex h-10 shrink-0 items-center gap-2.5 rounded-[8px] px-3 text-sm font-medium select-none transition-colors duration-100 md:w-full ${
                                        selected
                                            ? "bg-neutral-800 text-neutral-100 light:bg-neutral-100 light:text-neutral-900"
                                            : "text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-100 light:text-neutral-500 light:hover:bg-neutral-100/70 light:hover:text-neutral-900"
                                    }`}
                                >
                                    <Icon size={18} strokeWidth={1.85} filled={selected} />
                                    {t(`tabs.${key}`)}
                                </button>
                            );
                        })}
                    </div>

                    <div
                        role="tabpanel"
                        id={`${titleId}-panel`}
                        aria-labelledby={`${titleId}-tab-${tab}`}
                        tabIndex={0}
                        className="min-h-0 flex-1 overflow-y-auto p-5 outline-none md:p-6"
                    >
                        {tab === "account" && <AccountPanel user={user} />}
                        {tab === "appearance" && <AppearancePanel />}
                        {tab === "language" && <LanguagePanel />}
                        {tab === "accessibility" && <AccessibilityPanel />}
                        {tab === "privacy" && <PrivacyPanel />}
                    </div>
                </div>
            </motion.div>
        </motion.dialog>
    );
}
