"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { AtSign, Briefcase, Building2, Eye, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/skills/skill-badge";
import { Logo } from "@/components/ui/logo";
import { authClient } from "@/lib/auth/client";
import {
    saveFocusAction,
    saveIdentityAction,
    saveTypeAction,
    skipOnboardingAction,
} from "@/modules/onboarding/actions";
import type { OrganizationRole } from "@/modules/onboarding/schema";
import { ORGANIZATION_ROLES, SECONDARY_SKILLS_MAX } from "@/modules/onboarding/types";
import {
    DISPLAY_NAME_MAX,
    HANDLE_MAX,
    ORGANIZATION_MAX,
    validateDisplayName,
    validateHandle,
    validateOrganization,
} from "@/modules/onboarding/rules";
import type { Role } from "@/modules/showcase/schema";
import { SKILL_SLUGS, type SkillSlug } from "@/modules/skills/catalog";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

type Step = "type" | "identity" | "focus";
type FieldName = "name" | "handle" | "skill" | "organization" | "role" | "form";
type ErrorCode =
    | "name_invalid"
    | "handle_invalid"
    | "handle_reserved"
    | "handle_taken"
    | "skill_required"
    | "skills_invalid"
    | "organization_invalid"
    | "organization_role_required"
    | "generic";
type Errors = Partial<Record<FieldName, ErrorCode>>;

type OnboardingFlowProps = {
    initial: {
        stage: Step | "done";
        accountType: Role;
        displayName: string;
        handle: string;
        skill: SkillSlug | null;
        secondarySkills: SkillSlug[];
        organization: string;
        organizationRole: OrganizationRole | null;
    };
};

const TYPE_OPTIONS: { value: Role; icon: LucideIcon }[] = [
    { value: "viewer", icon: Eye },
    { value: "talent", icon: Sparkles },
    { value: "business", icon: Briefcase },
];

const FIELD_FOR_ERROR: Record<string, FieldName> = {
    name_invalid: "name",
    handle_invalid: "handle",
    handle_reserved: "handle",
    handle_taken: "handle",
    skill_required: "skill",
    skills_invalid: "skill",
    organization_invalid: "organization",
    organization_role_required: "role",
};

const INPUT_WRAPPER =
    "relative flex h-12 items-center rounded-[12px] border transition-colors duration-100 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40";
const INPUT_IDLE = "border-neutral-700/80 light:border-neutral-300";
const INPUT_INVALID = "border-neutral-400 light:border-neutral-600";
const INPUT =
    "h-full w-full rounded-[12px] bg-transparent py-0 pr-4 pl-12 text-sm align-middle text-neutral-100 placeholder:text-neutral-500 placeholder:grayscale focus:outline-none rtl:pr-12 rtl:pl-4 rtl:text-right light:text-neutral-900 light:placeholder:text-neutral-500";
const INPUT_ICON = "pointer-events-none absolute start-4 text-neutral-400 grayscale light:text-neutral-500";
const LABEL = "mb-2 block text-xs font-medium leading-none text-neutral-300 grayscale select-none light:text-neutral-700";
const HINT = "mt-2 text-xs text-neutral-500 grayscale";
const ERROR = "mt-2 text-xs text-neutral-300 light:text-neutral-700";
const CHOICE =
    "flex cursor-pointer items-center gap-3 rounded-[16px] p-4 select-none inset-ring-2 inset-ring-neutral-800 transition-colors duration-100 hover:bg-neutral-800/40 has-[:checked]:bg-neutral-800/70 has-[:checked]:inset-ring-neutral-500 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neutral-100/80 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40 has-[:disabled]:hover:bg-transparent light:inset-ring-neutral-200 light:hover:bg-neutral-100 light:has-[:checked]:bg-neutral-100 light:has-[:checked]:inset-ring-neutral-500 light:has-[:focus-visible]:outline-neutral-900/80";
const PRIMARY =
    "mt-8 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-neutral-700 px-6 text-sm font-semibold leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 active:text-neutral-100 aria-disabled:cursor-wait aria-disabled:opacity-70 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:hover:text-neutral-900 light:active:bg-neutral-500 light:active:text-neutral-950";
const GHOST =
    "inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200 active:bg-neutral-700/60 active:text-neutral-100 aria-disabled:cursor-wait aria-disabled:opacity-70 light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900 light:active:bg-neutral-200/70 light:active:text-neutral-900";

export function OnboardingFlow({ initial }: OnboardingFlowProps) {
    const t = useTranslations("Onboarding");
    const ts = useTranslations("Skills");
    const router = useRouter();
    const headingRef = useRef<HTMLHeadingElement>(null);
    const [pending, startTransition] = useTransition();

    const [step, setStep] = useState<Step>(initial.stage === "done" ? "type" : initial.stage);
    const [accountType, setAccountType] = useState<Role>(initial.accountType);
    const [displayName, setDisplayName] = useState(initial.displayName);
    const [handle, setHandle] = useState(initial.handle);
    const [skill, setSkill] = useState<SkillSlug | null>(initial.skill);
    const [secondarySkills, setSecondarySkills] = useState<SkillSlug[]>(initial.secondarySkills);
    const [organization, setOrganization] = useState(initial.organization);
    const [organizationRole, setOrganizationRole] = useState<OrganizationRole | null>(initial.organizationRole);
    const [errors, setErrors] = useState<Errors>({});
    const [signingOut, setSigningOut] = useState(false);

    const steps: Step[] = accountType === "viewer" ? ["type", "identity"] : ["type", "identity", "focus"];
    const index = Math.max(0, steps.indexOf(step));
    const isLast = index === steps.length - 1;
    const busy = pending || signingOut;

    useEffect(() => {
        headingRef.current?.focus({ preventScroll: true });
    }, [step]);

    function fail(code: string) {
        const known = code in FIELD_FOR_ERROR;
        setErrors({ [known ? FIELD_FOR_ERROR[code] : "form"]: known ? (code as ErrorCode) : "generic" });
    }

    function finish(destination: "/explore" | "/explore?create=1" = "/explore") {
        router.replace(destination);
    }

    function run(task: () => Promise<{ ok: boolean; error?: string; stage?: string }>, onSuccess: (stage?: string) => void) {
        setErrors({});
        startTransition(async () => {
            const result = await task();
            if (result.ok) return onSuccess(result.stage);
            if (result.error === "unauthenticated") return router.replace("/signin");
            fail(result.error ?? "generic");
        });
    }

    function submit(event: React.FormEvent) {
        event.preventDefault();
        if (busy) return;

        if (step === "type") {
            return run(() => saveTypeAction(accountType), () => setStep("identity"));
        }

        if (step === "identity") {
            const name = validateDisplayName(displayName);
            if (!name.ok) return setErrors({ name: "name_invalid" });
            const slug = validateHandle(handle);
            if (!slug.ok) return setErrors({ handle: slug.error as ErrorCode });
            return run(
                () => saveIdentityAction(name.value, slug.value),
                (stage) => (stage === "done" ? finish() : setStep("focus")),
            );
        }

        if (accountType === "talent") {
            if (!skill) return setErrors({ skill: "skill_required" });
            return run(() => saveFocusAction({ skill, secondarySkills }), () => finish("/explore?create=1"));
        }
        const org = validateOrganization(organization);
        if (!org.ok) return setErrors({ organization: "organization_invalid" });
        if (!organizationRole) return setErrors({ role: "organization_role_required" });
        run(() => saveFocusAction({ organization: org.value, organizationRole }), () => finish());
    }

    function skip() {
        if (busy) return;
        run(() => skipOnboardingAction(), () => finish());
    }

    async function signOut() {
        if (busy) return;
        setSigningOut(true);
        await authClient.signOut();
        window.location.replace("/signin");
    }

    function back() {
        if (busy) return;
        setErrors({});
        setStep(steps[Math.max(0, index - 1)]);
    }

    function choosePrimary(slug: SkillSlug) {
        setSkill(slug);
        setSecondarySkills((current) => current.filter((item) => item !== slug));
    }

    function toggleSecondary(slug: SkillSlug) {
        setSecondarySkills((current) =>
            current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
        );
    }

    const copy =
        step === "type"
            ? "type"
            : step === "identity"
              ? "identity"
              : accountType === "talent"
                ? "focus.talent"
                : "focus.business";

    return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-neutral-900 px-6 tracking-[-0.015em] text-neutral-100 light:bg-white light:text-neutral-900 lg:px-8">
            <section className="relative flex min-h-dvh w-full max-w-md flex-col py-10">
                <header className="flex items-center justify-between py-2">
                    <Logo size={16} />
                    <button
                        type="button"
                        onClick={step === "focus" ? skip : signOut}
                        aria-disabled={busy}
                        className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200 aria-disabled:cursor-wait aria-disabled:opacity-60 light:text-neutral-600 light:hover:text-neutral-900"
                    >
                        {step === "focus" ? t("skip") : t("signOut")}
                    </button>
                </header>

                <div className="my-auto py-12">
                    <div
                        role="progressbar"
                        aria-label={t("progress", { current: index + 1, total: steps.length })}
                        aria-valuemin={1}
                        aria-valuemax={steps.length}
                        aria-valuenow={index + 1}
                        className="mb-8 flex gap-1.5"
                    >
                        {steps.map((name, position) => (
                            <span
                                key={name}
                                aria-hidden="true"
                                className={`h-1 flex-1 rounded-full transition-colors duration-150 ${
                                    position <= index
                                        ? "bg-neutral-100 light:bg-neutral-900"
                                        : "bg-neutral-800 light:bg-neutral-200"
                                }`}
                            />
                        ))}
                    </div>

                    <div className="mb-8 space-y-2">
                        <h1 ref={headingRef} tabIndex={-1} className="text-[1.5rem] leading-tight font-bold outline-none">
                            {t(`${copy}.title`)}
                        </h1>
                        <p className="text-sm text-neutral-400 grayscale light:text-neutral-600">{t(`${copy}.description`)}</p>
                    </div>

                    <form onSubmit={submit} noValidate>
                        {step === "type" && (
                            <div role="radiogroup" aria-label={t("type.title")} className="space-y-3">
                                {TYPE_OPTIONS.map(({ value, icon: Icon }) => (
                                    <label key={value} className={CHOICE}>
                                        <input
                                            type="radio"
                                            name="accountType"
                                            value={value}
                                            checked={accountType === value}
                                            onChange={() => setAccountType(value)}
                                            className="sr-only"
                                        />
                                        <span
                                            aria-hidden="true"
                                            className="inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-neutral-800 text-neutral-200 grayscale light:bg-neutral-200 light:text-neutral-800"
                                        >
                                            <Icon size={20} strokeWidth={1.85} />
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-sm font-semibold">{t(`type.options.${value}.title`)}</span>
                                            <span className="mt-0.5 block text-xs text-neutral-400 grayscale light:text-neutral-600">
                                                {t(`type.options.${value}.description`)}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        )}

                        {step === "identity" && (
                            <div className="space-y-5">
                                <div>
                                    <label htmlFor="onboarding-name" className={LABEL}>
                                        {t("identity.name.label")}
                                    </label>
                                    <div className={`${INPUT_WRAPPER} ${errors.name ? INPUT_INVALID : INPUT_IDLE}`}>
                                        <UserRound size="1rem" strokeWidth={2} aria-hidden="true" className={INPUT_ICON} />
                                        <input
                                            id="onboarding-name"
                                            name="name"
                                            dir="auto"
                                            autoComplete="name"
                                            maxLength={DISPLAY_NAME_MAX}
                                            value={displayName}
                                            onChange={(event) => setDisplayName(event.target.value)}
                                            placeholder={t("identity.name.placeholder")}
                                            style={{ lineHeight: "1.125rem" }}
                                            aria-invalid={errors.name ? true : undefined}
                                            aria-describedby={errors.name ? "onboarding-name-error" : undefined}
                                            className={INPUT}
                                        />
                                    </div>
                                    {errors.name && (
                                        <p id="onboarding-name-error" role="alert" className={ERROR}>
                                            {t(`errors.${errors.name}`)}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="onboarding-handle" className={LABEL}>
                                        {t("identity.handle.label")}
                                    </label>
                                    <div className={`${INPUT_WRAPPER} ${errors.handle ? INPUT_INVALID : INPUT_IDLE}`}>
                                        <AtSign size="1rem" strokeWidth={2} aria-hidden="true" className={INPUT_ICON} />
                                        <input
                                            id="onboarding-handle"
                                            name="handle"
                                            dir="ltr"
                                            autoComplete="username"
                                            autoCapitalize="none"
                                            autoCorrect="off"
                                            spellCheck={false}
                                            maxLength={HANDLE_MAX + 1}
                                            value={handle}
                                            onChange={(event) => setHandle(event.target.value)}
                                            placeholder={t("identity.handle.placeholder")}
                                            style={{ lineHeight: "1.125rem" }}
                                            aria-invalid={errors.handle ? true : undefined}
                                            aria-describedby="onboarding-handle-hint"
                                            className={INPUT}
                                        />
                                    </div>
                                    <p
                                        id="onboarding-handle-hint"
                                        role={errors.handle ? "alert" : undefined}
                                        className={errors.handle ? ERROR : HINT}
                                    >
                                        {errors.handle ? t(`errors.${errors.handle}`) : t("identity.handle.hint")}
                                    </p>
                                </div>
                            </div>
                        )}

                        {step === "focus" && accountType === "talent" && (
                            <div className="space-y-6">
                                <div>
                                    <span id="onboarding-primary-label" className={LABEL}>
                                        {t("focus.talent.primary.label")}
                                    </span>
                                    <div role="radiogroup" aria-labelledby="onboarding-primary-label" className="grid grid-cols-2 gap-3">
                                        {SKILL_SLUGS.map((slug) => {
                                            const Icon = SKILL_ICONS[slug];
                                            return (
                                                <label key={slug} className={`${CHOICE} h-12 gap-2.5 rounded-[12px] px-3.5 py-0`}>
                                                    <input
                                                        type="radio"
                                                        name="skill"
                                                        value={slug}
                                                        checked={skill === slug}
                                                        onChange={() => choosePrimary(slug)}
                                                        className="sr-only"
                                                    />
                                                    <Icon size={16} strokeWidth={1.85} aria-hidden="true" className="shrink-0 grayscale" />
                                                    <span className="truncate text-sm font-medium">{ts(slug)}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    {errors.skill && (
                                        <p role="alert" className={ERROR}>
                                            {t(`errors.${errors.skill}`)}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <span id="onboarding-secondary-label" className={LABEL}>
                                        {t("focus.talent.secondary.label")}
                                    </span>
                                    <div role="group" aria-labelledby="onboarding-secondary-label" className="flex flex-wrap gap-2">
                                        {SKILL_SLUGS.filter((slug) => slug !== skill).map((slug) => {
                                            const Icon = SKILL_ICONS[slug];
                                            const checked = secondarySkills.includes(slug);
                                            return (
                                                <label
                                                    key={slug}
                                                    className={`${CHOICE} h-10 gap-2 rounded-[12px] px-3 py-0`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        name="secondarySkills"
                                                        value={slug}
                                                        checked={checked}
                                                        disabled={!checked && secondarySkills.length >= SECONDARY_SKILLS_MAX}
                                                        onChange={() => toggleSecondary(slug)}
                                                        className="sr-only"
                                                    />
                                                    <Icon size={14} strokeWidth={1.85} aria-hidden="true" className="shrink-0 grayscale" />
                                                    <span className="text-xs font-medium">{ts(slug)}</span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <p className={HINT}>{t("focus.talent.secondary.hint", { max: SECONDARY_SKILLS_MAX })}</p>
                                </div>
                            </div>
                        )}

                        {step === "focus" && accountType === "business" && (
                            <div className="space-y-6">
                                <div>
                                    <label htmlFor="onboarding-organization" className={LABEL}>
                                        {t("focus.business.organization.label")}
                                    </label>
                                    <div className={`${INPUT_WRAPPER} ${errors.organization ? INPUT_INVALID : INPUT_IDLE}`}>
                                        <Building2 size="1rem" strokeWidth={2} aria-hidden="true" className={INPUT_ICON} />
                                        <input
                                            id="onboarding-organization"
                                            name="organization"
                                            dir="auto"
                                            autoComplete="organization"
                                            maxLength={ORGANIZATION_MAX}
                                            value={organization}
                                            onChange={(event) => setOrganization(event.target.value)}
                                            placeholder={t("focus.business.organization.placeholder")}
                                            style={{ lineHeight: "1.125rem" }}
                                            aria-invalid={errors.organization ? true : undefined}
                                            aria-describedby={errors.organization ? "onboarding-organization-error" : undefined}
                                            className={INPUT}
                                        />
                                    </div>
                                    {errors.organization && (
                                        <p id="onboarding-organization-error" role="alert" className={ERROR}>
                                            {t(`errors.${errors.organization}`)}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <span id="onboarding-role-label" className={LABEL}>
                                        {t("focus.business.role.label")}
                                    </span>
                                    <div role="radiogroup" aria-labelledby="onboarding-role-label" className="space-y-3">
                                        {ORGANIZATION_ROLES.map((value) => (
                                            <label key={value} className={`${CHOICE} rounded-[12px] px-4 py-3`}>
                                                <input
                                                    type="radio"
                                                    name="organizationRole"
                                                    value={value}
                                                    checked={organizationRole === value}
                                                    onChange={() => setOrganizationRole(value)}
                                                    className="sr-only"
                                                />
                                                <span className="min-w-0">
                                                    <span className="block text-sm font-semibold">{t(`focus.business.role.options.${value}.title`)}</span>
                                                    <span className="mt-0.5 block text-xs text-neutral-400 grayscale light:text-neutral-600">
                                                        {t(`focus.business.role.options.${value}.description`)}
                                                    </span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                    {errors.role && (
                                        <p role="alert" className={ERROR}>
                                            {t(`errors.${errors.role}`)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {errors.form && (
                            <p
                                role="alert"
                                className="mt-5 rounded-[12px] bg-neutral-800/60 px-4 py-3 text-xs text-neutral-300 grayscale light:bg-neutral-100 light:text-neutral-700"
                            >
                                {t(`errors.${errors.form}`)}
                            </p>
                        )}

                        <motion.button
                            type="submit"
                            aria-disabled={busy}
                            whileTap={busy ? undefined : { scale: 0.985 }}
                            transition={{ duration: 0.12, ease: FAST_EASE }}
                            className={PRIMARY}
                        >
                            {pending ? t("saving") : isLast ? t("finish") : t("continue")}
                        </motion.button>
                    </form>

                    {index > 0 && (
                        <div className="mt-4">
                            <motion.button
                                type="button"
                                onClick={back}
                                aria-disabled={busy}
                                whileTap={busy ? undefined : { scale: 0.985 }}
                                transition={{ duration: 0.12, ease: FAST_EASE }}
                                className={GHOST}
                            >
                                {t("back")}
                            </motion.button>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
