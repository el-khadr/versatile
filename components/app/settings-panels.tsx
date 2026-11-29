"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar } from "@/components/ui/avatar";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { TextSizeControl } from "@/components/ui/text-size-control";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import type { CurrentUser } from "@/modules/identity/schema";

const LABEL = "text-[0.6875rem] leading-none text-neutral-400 light:text-neutral-600";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-2">
            <h3 className={LABEL}>{title}</h3>
            {children}
        </section>
    );
}

export function AccountPanel({ user }: { user: CurrentUser }) {
    const t = useTranslations("Settings.account");

    const rows = [
        { key: "displayName", value: <span dir="auto">{user.displayName}</span> },
        { key: "username", value: <bdi dir="ltr">@{user.handle}</bdi> },
        { key: "mobile", value: user.phone ? <bdi dir="ltr">{user.phone}</bdi> : null },
        { key: "email", value: user.email ? <bdi dir="ltr">{user.email}</bdi> : null },
    ] as const;

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-3">
                <Avatar name={user.displayName} avatarKey={user.avatarKey} size={56} />
                <div className="min-w-0">
                    <p dir="auto" className="truncate text-base font-semibold">
                        {user.displayName}
                    </p>
                    <p className="truncate text-sm text-neutral-400 light:text-neutral-600">
                        <bdi dir="ltr">@{user.handle}</bdi>
                    </p>
                </div>
            </div>

            <dl className="divide-y divide-neutral-800 rounded-[16px] border border-neutral-800 light:divide-neutral-200 light:border-neutral-200">
                {rows.map(({ key, value }) => (
                    <div key={key} className="flex items-center justify-between gap-4 px-4 py-3">
                        <div className="min-w-0">
                            <dt className="text-xs text-neutral-500">{t(key)}</dt>
                            <dd className="truncate text-sm font-medium">{value ?? t("notSet")}</dd>
                        </div>
                        <button
                            type="button"
                            disabled
                            className="h-8 shrink-0 rounded-[8px] px-3 text-xs font-medium text-neutral-500 select-none inset-ring-2 inset-ring-neutral-800 light:inset-ring-neutral-200"
                        >
                            {t("edit")}
                        </button>
                    </div>
                ))}
            </dl>
            <p className="text-xs text-neutral-500">{t("hint")}</p>
        </div>
    );
}

export function AppearancePanel() {
    const t = useTranslations("Accessibility");

    return (
        <div className="space-y-6">
            <Section title={t("theme.label")}>
                <ThemeSwitcher stretch />
            </Section>
            <Section title={t("language.label")}>
                <LanguageSwitcher />
            </Section>
        </div>
    );
}

export function AccessibilityPanel() {
    const t = useTranslations("Settings.accessibility");

    return (
        <div className="space-y-6">
            <TextSizeControl />
            <Section title={t("motionTitle")}>
                <p className="text-sm leading-relaxed text-neutral-300 light:text-neutral-700">{t("motionBody")}</p>
            </Section>
        </div>
    );
}

const POLICIES = [
    { key: "privacy", href: "/privacy" },
    { key: "terms", href: "/terms" },
    { key: "security", href: "/security" },
] as const;

export function PrivacyPanel() {
    const t = useTranslations("Settings.privacy");

    return (
        <div className="space-y-5">
            <Section title={t("policies")}>
                <ul className="divide-y divide-neutral-800 rounded-[16px] border border-neutral-800 light:divide-neutral-200 light:border-neutral-200">
                    {POLICIES.map(({ key, href }) => (
                        <li key={key}>
                            <Link
                                href={href}
                                className="flex h-12 items-center justify-between gap-3 px-4 text-sm font-medium transition-colors duration-100 hover:bg-neutral-800/50 light:hover:bg-neutral-100"
                            >
                                {t(key)}
                                <ArrowUpRight
                                    size={16}
                                    strokeWidth={1.85}
                                    aria-hidden="true"
                                    className="text-neutral-500 rtl:-scale-x-100"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            </Section>
            <p className="text-xs text-neutral-500">{t("more")}</p>
        </div>
    );
}
