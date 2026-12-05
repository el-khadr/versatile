"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { useCardEditor } from "@/components/card-editor/card-editor-provider";
import { useTranslations } from "next-intl";
import { AccountMenu } from "@/components/app/account-menu";
import { Logo } from "@/components/ui/logo";
import { CompassIcon, SearchIcon, SquarePlusIcon, type NavIconProps } from "@/components/ui/nav-icons";
import type { CurrentUser } from "@/modules/identity/schema";

type NavKey = "explore" | "create" | "search";

// Items with an href navigate, "dialog" items open the create popup; the rest are placeholders for later milestones (search: M5).
const ITEMS: { key: NavKey; icon: ComponentType<NavIconProps>; href?: string; dialog?: boolean }[] = [
    { key: "explore", icon: CompassIcon, href: "/explore" },
    { key: "create", icon: SquarePlusIcon, dialog: true },
    { key: "search", icon: SearchIcon, href: "/search" },
];

const ITEM =
    "inline-flex h-11 flex-1 items-center justify-center gap-3 rounded-[12px] px-3 text-neutral-400 select-none transition-colors duration-100 md:flex-none lg:justify-start";
const ITEM_HOVER = "bg-neutral-800/50 text-neutral-100 light:bg-neutral-200/50 light:text-neutral-900";
/** The selected item is drawn exactly like a hovered one: same background, same color for icon and text. */
const ITEM_ACTIVE = ITEM_HOVER;
const ITEM_IDLE =
    "hover:bg-neutral-800/50 hover:text-neutral-100 light:hover:bg-neutral-200/50 light:hover:text-neutral-900";

/**
 * Bottom bar on mobile, side rail on md+ (icons only), rail with labels on lg+.
 * The rail sits on the start side, so it flips automatically in RTL.
 * Bottom of the rail: the account menu.
 */
export function AppNav({ user }: { user: CurrentUser }) {
    const t = useTranslations("Nav");
    const pathname = usePathname();
    const editor = useCardEditor();

    return (
        <nav
            aria-label={t("label")}
            className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center gap-1 border-t border-neutral-800/90 bg-neutral-900 px-2 md:inset-x-auto md:inset-y-0 md:start-0 md:h-auto md:w-[4.5rem] md:flex-col md:items-stretch md:justify-start md:border-t-0 md:border-e md:px-2 md:py-6 lg:w-60 lg:px-3 light:border-neutral-200 light:bg-white"
        >
            <Link href="/explore" aria-label="Versatile" className="mb-4 hidden h-11 items-center justify-center px-3 md:flex lg:justify-start">
                <Logo size={18} />
            </Link>

            {ITEMS.map(({ key, icon: Icon, href, dialog }) => {
                const active = dialog ? editor.isOpen : !!href && (pathname === href || pathname.startsWith(`${href}/`));
                const content = (
                    <>
                        <Icon size={22} strokeWidth={1.85} filled={active} />
                        <span className="sr-only text-sm font-medium lg:not-sr-only">
                            {t(key)}
                            {!href && <span className="sr-only"> {t("soon")}</span>}
                        </span>
                    </>
                );

                if (dialog) {
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={editor.openCreate}
                            aria-haspopup="dialog"
                            aria-expanded={editor.isOpen}
                            className={`${ITEM} ${active ? ITEM_ACTIVE : ITEM_IDLE}`}
                        >
                            {content}
                        </button>
                    );
                }

                if (!href) {
                    return (
                        <button key={key} type="button" disabled className={`${ITEM} opacity-60 light:text-neutral-500`}>
                            {content}
                        </button>
                    );
                }

                return (
                    <Link
                        key={key}
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={`${ITEM} ${active ? ITEM_ACTIVE : ITEM_IDLE}`}
                    >
                        {content}
                    </Link>
                );
            })}

            <div className="hidden md:mt-auto md:block" />

            <AccountMenu user={user} />
        </nav>
    );
}
