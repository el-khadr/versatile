import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { Building2 } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { OwnerCardActions } from "@/components/profile/owner-card-actions";
import { ProfileSkeleton } from "@/components/profile/profile-skeleton";
import { ShareButton } from "@/components/profile/share-button";
import { ShowcaseCard } from "@/components/showcase/showcase-card";
import { SkillBadge } from "@/components/skills/skill-badge";
import { Avatar } from "@/components/ui/avatar";
import { VerificationBadge } from "@/components/ui/verification-badge";
import { getShowcaseRepository } from "@/lib/data";
import { getCurrentUser } from "@/modules/identity/current-user";
import { validateHandle } from "@/modules/onboarding/rules";
import { listInvitationsFor } from "@/modules/profile/queries";
import { getProfilePageData } from "./data";

type Params = { params: Promise<{ handle: string }> };

/** The handle as it must appear in the address, or null when it can not be a handle at all. */
function canonical(raw: string): string | null {
    const result = validateHandle(decodeURIComponent(raw));
    return result.ok ? result.value : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const handle = canonical((await params).handle);
    const data = handle ? await getProfilePageData(handle) : null;
    if (!data || !handle) return { robots: { index: false } };

    const [t, ts, tp, tm] = await Promise.all([
        getTranslations("Profile"),
        getTranslations("Skills"),
        getTranslations("Showcase.publisher"),
        getTranslations("Metadata"),
    ]);
    const { profile, cards } = data;
    const fields = [profile.skill, ...profile.secondarySkills].filter((slug) => slug !== null).map((slug) => ts(slug));
    const detail = profile.accountType === "business" ? profile.organization : fields.join(" · ");
    const description = [tp(profile.accountType), detail, cards[0]?.headline].filter(Boolean).join(" · ") || t("meta.fallbackDescription");
    const title = `${profile.displayName} (@${profile.handle})`;
    const pageTitle = `${title} · ${tm("siteTitle")}`;
    const image = { url: `/api/og/${profile.handle}`, width: 1200, height: 630, alt: title };

    return {
        title: { absolute: pageTitle },
        description,
        alternates: { canonical: `/${profile.handle}` },
        openGraph: { type: "profile", title: pageTitle, description, url: `/${profile.handle}`, images: [image] },
        twitter: { card: "summary_large_image", title: pageTitle, description, images: [image.url] },
    };
}

async function ProfileContent({ params }: Params) {
    const raw = (await params).handle;
    const handle = canonical(raw);
    if (!handle) notFound();
    if (handle !== raw) permanentRedirect(`/${handle}`);

    const data = await getProfilePageData(handle);
    if (!data) notFound();
    const { profile } = data;

    const viewer = await getCurrentUser();
    const isOwner = viewer?.id === profile.userId;
    const [t, ts, tp, format] = await Promise.all([
        getTranslations("Profile"),
        getTranslations("Skills"),
        getTranslations("Showcase.publisher"),
        getFormatter(),
    ]);

    // Your own view is never cached: it includes drafts and what was invited.
    const own = isOwner ? await getShowcaseRepository().getByHandle(handle, { includeDrafts: true }) : null;
    const published = (own ?? data.cards).filter((card) => card.status === "published");
    const drafts = (own ?? []).filter((card) => card.status === "draft");
    const invitations = isOwner ? await listInvitationsFor(profile.userId) : [];

    const fields = [profile.skill, ...profile.secondarySkills].filter((slug) => slug !== null);
    const memberSince = format.dateTime(new Date(profile.memberSince), { year: "numeric", month: "long", timeZone: "UTC" });

    return (
        <div className="mx-auto w-full max-w-3xl px-6 pt-10 pb-28 md:pb-12">
            <header className="flex items-start gap-5">
                <span className="relative inline-flex shrink-0">
                    <Avatar name={profile.displayName} avatarKey={profile.avatarKey} size={96} />
                    {profile.skill && <SkillBadge slug={profile.skill} className="absolute -bottom-0.5 -end-0.5" />}
                </span>
                <div className="min-w-0 flex-1 pt-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <h1 dir="auto" className="truncate text-[1.5rem] leading-tight font-bold">
                            {profile.displayName}
                        </h1>
                        {profile.badge && <VerificationBadge type={profile.badge} size={20} />}
                    </div>
                    <p className="mt-1 text-sm text-neutral-400 grayscale light:text-neutral-600">
                        <bdi dir="ltr">@{profile.handle}</bdi> · {profile.accountType === "viewer" ? t("viewer") : tp(profile.accountType)}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {fields.map((slug, index) => (
                            <span
                                key={slug}
                                className={`inline-flex rounded-[8px] px-2.5 py-1.5 text-xs font-medium leading-none ${
                                    index === 0
                                        ? "bg-neutral-700/70 text-neutral-100 light:bg-neutral-300 light:text-neutral-900"
                                        : "bg-neutral-800/70 text-neutral-300 light:bg-neutral-200/70 light:text-neutral-700"
                                }`}
                            >
                                {ts(slug)}
                            </span>
                        ))}
                        {profile.organization && (
                            <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-neutral-800/70 px-2.5 py-1.5 text-xs font-medium leading-none text-neutral-200 light:bg-neutral-200/70 light:text-neutral-800">
                                <Building2 size={13} strokeWidth={2} aria-hidden="true" />
                                <span dir="auto">{profile.organization}</span>
                                {profile.organizationRole && <span className="text-neutral-400 light:text-neutral-600">· {t(`roles.${profile.organizationRole}`)}</span>}
                            </span>
                        )}
                    </div>
                    <p className="mt-3 text-xs text-neutral-500 grayscale">{t("memberSince", { date: memberSince })}</p>
                </div>
                <ShareButton name={profile.displayName} />
            </header>

            {isOwner && (
                <section aria-labelledby="invitations-title" className="mt-10">
                    <h2 id="invitations-title" className="text-base font-semibold">
                        {t("invitations.title")}
                    </h2>
                    <p className="mt-1 text-sm text-neutral-400 grayscale light:text-neutral-600">{t("invitations.description")}</p>
                    {invitations.length === 0 ? (
                        <p className="mt-4 text-sm text-neutral-500">{t("invitations.empty")}</p>
                    ) : (
                        <ul className="mt-4 space-y-2">
                            {invitations.map((invitation) => (
                                <li key={invitation.id} className="flex items-center gap-3 rounded-[16px] bg-neutral-800/50 px-4 py-3 light:bg-neutral-100">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex min-w-0 items-center gap-1">
                                            <a href={`/${invitation.sender.handle}`} dir="auto" className="truncate text-sm font-semibold hover:underline">
                                                {invitation.sender.displayName}
                                            </a>
                                            {invitation.sender.badge && <VerificationBadge type={invitation.sender.badge} size={15} />}
                                        </div>
                                        <p className="truncate text-xs text-neutral-400 grayscale light:text-neutral-600">
                                            {[invitation.sender.organization, invitation.sender.organizationRole && t(`roles.${invitation.sender.organizationRole}`)].filter(Boolean).join(" · ")}
                                        </p>
                                        <p dir="auto" className="mt-1 truncate text-xs text-neutral-500">
                                            {t("invitations.for", { headline: invitation.cardHeadline })}
                                        </p>
                                    </div>
                                    <time dateTime={invitation.createdAt} className="shrink-0 text-xs text-neutral-500">
                                        {format.dateTime(new Date(invitation.createdAt), { dateStyle: "medium", timeZone: "UTC" })}
                                    </time>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {drafts.length > 0 && (
                <section aria-labelledby="drafts-title" className="mt-10">
                    <h2 id="drafts-title" className="text-base font-semibold">
                        {t("drafts.title")}
                    </h2>
                    <p className="mt-1 mb-4 text-sm text-neutral-400 grayscale light:text-neutral-600">{t("drafts.description")}</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {drafts.map((card) => (
                            <ShowcaseCard key={card.id} card={card} showOwner={false} actions={<OwnerCardActions card={card} />} />
                        ))}
                    </div>
                </section>
            )}

            {profile.accountType !== "business" && (
                <section aria-labelledby="work-title" className="mt-10">
                    <h2 id="work-title" className="mb-4 text-base font-semibold">
                        {t("cards.title")}
                    </h2>
                    {published.length === 0 ? (
                        <p className="text-sm text-neutral-500">{isOwner ? t("cards.emptyOwner") : t("cards.empty")}</p>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            {published.map((card) => (
                                <ShowcaseCard key={card.id} card={card} showOwner={false} actions={isOwner ? <OwnerCardActions card={card} /> : undefined} />
                            ))}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

export default function ProfilePage({ params }: Params) {
    return (
        <Suspense fallback={<ProfileSkeleton />}>
            <ProfileContent params={params} />
        </Suspense>
    );
}
