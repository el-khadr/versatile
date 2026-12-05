"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
    ChevronsUpDown,
    CircleHelp,
    LogOut,
    Settings,
    UserRound,
    type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { SettingsDialog } from "@/components/app/settings-dialog";
import { authClient } from "@/lib/auth/client";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { Avatar } from "@/components/ui/avatar";
import type { CurrentUser } from "@/modules/identity/schema";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

type EntryKey = "viewProfile" | "settings" | "help" | "signOut";
type Entry = { key: EntryKey; icon: LucideIcon; href?: string; action?: "settings" | "signOut"; soon?: boolean };

// Groups are separated by a divider. Entries without href/action are placeholders for later milestones.
const GROUPS: Entry[][] = [
    [
        { key: "viewProfile", icon: UserRound, soon: true },
        { key: "settings", icon: Settings, action: "settings" },
    ],
    [{ key: "help", icon: CircleHelp, soon: true }],
    [{ key: "signOut", icon: LogOut, action: "signOut" }],
];

const TRIGGER =
    "inline-flex h-12 w-full items-center justify-center gap-3 rounded-[12px] px-2 text-start select-none transition-colors duration-100 hover:bg-neutral-800/50 light:hover:bg-neutral-200/50 lg:justify-start lg:px-2.5";
const ITEM =
    "flex h-10 w-full items-center gap-3 rounded-[8px] px-2.5 text-start text-sm font-medium select-none outline-none transition-colors duration-100";
const ITEM_ACTIVE =
    "text-neutral-200 hover:bg-neutral-700/60 focus-visible:bg-neutral-700/60 light:text-neutral-800 light:hover:bg-neutral-200/80 light:focus-visible:bg-neutral-200/80";
const ITEM_SOON = "cursor-default text-neutral-500 light:text-neutral-400";

// Opens toward the end on the mobile bar, toward the start side next to the rail
const PLACEMENT =
    "end-0 origin-bottom-right rtl:origin-bottom-left md:end-auto md:start-0 md:origin-bottom-left md:rtl:origin-bottom-right";

export function AccountMenu({ user }: { user: CurrentUser }) {
    const t = useTranslations("Account");
    const tn = useTranslations("Nav");
    const [open, setOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const menuId = useId();

    function items() {
        return Array.from(
            menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') ?? [],
        );
    }

    useEffect(() => {
        if (!open) return;

        function handlePointerDownOutside(event: PointerEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setOpen(false);
        }
        function handleKeyDown(event: globalThis.KeyboardEvent) {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handlePointerDownOutside);
        document.addEventListener("keydown", handleKeyDown);
        // Move focus into the menu so it is keyboard-operable straight away
        const frame = requestAnimationFrame(() => items()[0]?.focus());
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("pointerdown", handlePointerDownOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const list = items();
        const index = list.indexOf(document.activeElement as HTMLElement);
        let next: number;
        if (event.key === "ArrowDown") next = (index + 1) % list.length;
        else if (event.key === "ArrowUp") next = (index - 1 + list.length) % list.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = list.length - 1;
        else return;
        event.preventDefault();
        list[next]?.focus();
    }

    function openSettings() {
        setOpen(false);
        setSettingsOpen(true);
    }

    async function handleSignOut() {
        setOpen(false);
        await authClient.signOut();
        window.location.replace("/signin");
    }

    return (
        <div ref={wrapperRef} className="relative flex-1 md:flex-none">
            <button
                ref={buttonRef}
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={menuId}
                className={`${TRIGGER} ${open ? "bg-neutral-800/70 light:bg-neutral-200/70" : ""}`}
            >
                <Avatar name={user.displayName} avatarKey={user.avatarKey} size={36} />
                <span className="sr-only min-w-0 flex-1 lg:not-sr-only">
                    <span className="flex min-w-0 items-center gap-1">
                        <span dir="auto" className="block truncate text-sm font-semibold text-neutral-100 light:text-neutral-900">
                            {user.displayName}
                        </span>
                        {user.badge && <VerificationBadge type={user.badge} size={14} />}
                    </span>
                    <span className="block truncate text-xs text-neutral-500">
                        <bdi dir="ltr">@{user.handle}</bdi>
                    </span>
                </span>
                <ChevronsUpDown
                    size={16}
                    strokeWidth={1.85}
                    aria-hidden="true"
                    className="hidden shrink-0 text-neutral-500 lg:block"
                />
            </button>

            <AnimatePresence initial={false}>
                {open && (
                    <motion.div
                        key="account-menu"
                        ref={menuRef}
                        id={menuId}
                        role="menu"
                        aria-label={t("menuLabel")}
                        onKeyDown={handleMenuKeyDown}
                        initial={{ opacity: 0, scale: 0.96, y: 4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 4 }}
                        transition={{ duration: 0.12, ease: FAST_EASE }}
                        className={`absolute bottom-full z-50 mb-3 w-64 max-w-[calc(100vw-2rem)] ${PLACEMENT} rounded-[12px] border border-neutral-700/80 bg-neutral-800 p-1.5 shadow-lg select-none light:border-neutral-300 light:bg-neutral-100`}
                    >
                        <div className="flex items-center gap-3 px-2.5 py-2">
                            <Avatar name={user.displayName} avatarKey={user.avatarKey} size={40} />
                            <div className="min-w-0">
                                <div className="flex min-w-0 items-center gap-1">
                                    <p dir="auto" className="truncate text-sm font-semibold text-neutral-100 light:text-neutral-900">
                                        {user.displayName}
                                    </p>
                                    {user.badge && <VerificationBadge type={user.badge} size={15} />}
                                </div>
                                <p className="truncate text-xs text-neutral-400 light:text-neutral-600">
                                    <bdi dir="ltr">@{user.handle}</bdi>
                                </p>
                            </div>
                        </div>

                        {GROUPS.map((group, groupIndex) => (
                            <div key={groupIndex} className="mt-1 border-t border-neutral-700/60 pt-1 light:border-neutral-300">
                                {group.map(({ key, icon: Icon, href, action, soon }) => {
                                    const content = (
                                        <>
                                            <Icon size={18} strokeWidth={1.85} aria-hidden="true" />
                                            <span>{t(key)}</span>
                                            {soon && <span className="sr-only">{tn("soon")}</span>}
                                        </>
                                    );

                                    if (soon) {
                                        return (
                                            <div
                                                key={key}
                                                role="menuitem"
                                                aria-disabled="true"
                                                title={tn("soon")}
                                                className={`${ITEM} ${ITEM_SOON}`}
                                            >
                                                {content}
                                            </div>
                                        );
                                    }
                                    if (href) {
                                        return (
                                            <Link
                                                key={key}
                                                href={href}
                                                role="menuitem"
                                                tabIndex={-1}
                                                onClick={() => setOpen(false)}
                                                className={`${ITEM} ${ITEM_ACTIVE}`}
                                            >
                                                {content}
                                            </Link>
                                        );
                                    }
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            role="menuitem"
                                            tabIndex={-1}
                                            onClick={action === "settings" ? openSettings : action === "signOut" ? handleSignOut : undefined}
                                            className={`${ITEM} ${ITEM_ACTIVE}`}
                                        >
                                            {content}
                                        </button>
                                    );
                                })}
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence onExitComplete={() => buttonRef.current?.focus()}>
                {settingsOpen && <SettingsDialog key="settings" user={user} onClose={() => setSettingsOpen(false)} />}
            </AnimatePresence>
        </div>
    );
}
