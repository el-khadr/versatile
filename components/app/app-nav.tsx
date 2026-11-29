"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { useTranslations } from "next-intl";
import { AccountMenu } from "@/components/app/account-menu";
import { Logo } from "@/components/ui/logo";
import { CompassIcon, SearchIcon, SquarePlusIcon, type NavIconProps } from "@/components/ui/nav-icons";
import type { CurrentUser } from "@/modules/identity/schema";

type NavKey = "explore" | "create" | "search";

// Items without an href are placeholders for later milestones (create: M4, search: M5).
const ITEMS: { key: NavKey; icon: ComponentType<NavIconProps>; href?: string }[] = [
    { key: "explore", icon: CompassIcon, href: "/explore" },
    { key: "create", icon: SquarePlusIcon },
    { key: "search", icon: SearchIcon },
];

const ITEM =
    "inline-flex h-11 flex-1 items-center justify-center gap-3 rounded-[12px] px-3 text-neutral-400 select-none transition-colors duration-100 md:flex-none lg:justify-start";
const ITEM_ACTIVE = "bg-neutral-800/70 text-neutral-100 light:bg-neutral-200/70 light:text-neutral-900";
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

    return (
        <nav
            aria-label={t("label")}
            className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center gap-1 border-t border-neutral-800/90 bg-neutral-900 px-2 md:inset-x-auto md:inset-y-0 md:start-0 md:h-auto md:w-[4.5rem] md:flex-col md:items-stretch md:justify-start md:border-t-0 md:border-e md:px-2 md:py-6 lg:w-60 lg:px-3 light:border-neutral-200 light:bg-white"
        >
            <Link href="/explore" aria-label="Versatile" className="mb-4 hidden h-11 items-center justify-center px-3 md:flex lg:justify-start">
                <Logo size={18} className="text-neutral-300 light:text-neutral-700" />
            </Link>

            {ITEMS.map(({ key, icon: Icon, href }) => {
                const active = !!href && (pathname === href || pathname.startsWith(`${href}/`));
                const content = (
                    <>
                        <Icon size={22} strokeWidth={1.85} filled={active} />
                        <span className={`sr-only text-sm lg:not-sr-only ${active ? "font-semibold" : "font-medium"}`}>
                            {t(key)}
                            {!href && <span className="sr-only"> {t("soon")}</span>}
                        </span>
                    </>
                );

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
