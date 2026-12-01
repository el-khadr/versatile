"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    DEFAULT_PHONE_GROUPS,
    type CountryOption,
} from "@/constants/countries";
import {
    detectCountryFromIp,
    FALLBACK_COUNTRY,
    formatSpacedDigits,
    isValidEmail,
    matchCountryByDialDigits,
} from "@/lib/auth/validation";
import { Logo } from "@/components/ui/logo";
import { AuthSkeleton } from "@/components/auth/auth-skeleton";
import { SmartPhoneInput } from "@/components/auth/smart-phone-input";
import {
    ThirdPartyProviders,
    THIRD_PARTY_PROVIDER_LABELS,
    type ThirdPartyProvider,
} from "@/components/auth/third-party-providers";
import {
    ForgotPassword,
    type ForgotPasswordStep,
} from "@/components/auth/forgot-password";
import { authClient, type AuthError } from "@/lib/auth/client";
import { AUTH_PHONE_ENABLED } from "@/lib/auth/config";
import { isolate } from "@/i18n/bidi";
import { AuthRegistrationFooter } from "@/components/auth/auth-registration-footer";

type AuthMode = "join" | "signin";
type AuthChannel = "credentials" | "providers" | "forgot" | "verify";
type IdentifierKind = "phone" | "email";

type AuthSplitShellProps = {
    initialMode?: AuthMode;
    sideOn?: "left" | "right";
    year?: number;
};

const FAST_EASE = [0.22, 1, 0.36, 1] as const;
const RESEND_COOLDOWN_SECONDS = 30;

export function AuthSplitShell({
    initialMode = "join",
    year,
}: AuthSplitShellProps) {
    const router = useRouter();
    const t = useTranslations("Auth");
    const tc = useTranslations("Common");
    const [isPending, startTransition] = useTransition();
    const [pendingMode, setPendingMode] = useState<AuthMode>(initialMode);
    const mode = initialMode;

    const [channel, setChannel] = useState<AuthChannel>("credentials");
    const [identifierKind, setIdentifierKind] = useState<IdentifierKind>(
        AUTH_PHONE_ENABLED ? "phone" : "email"
    );

    const [selectedCountry, setSelectedCountry] = useState<CountryOption | null>(
        FALLBACK_COUNTRY
    );
    const [dialDigits, setDialDigits] = useState(FALLBACK_COUNTRY.dialCode);
    const [nationalDigits, setNationalDigits] = useState("");
    const [countryMenuOpen, setCountryMenuOpen] = useState(false);
    const [isDetectingCountry, setIsDetectingCountry] = useState(true);

    const nationalInputRef = useRef<HTMLInputElement | null>(null);
    const hasUserEditedPhoneRef = useRef(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [accountRecognized, setAccountRecognized] = useState(false);
    const [isCheckingAccount, setIsCheckingAccount] = useState(false);

    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [forgotStep, setForgotStep] = useState<ForgotPasswordStep>("request");
    const [isForgotBusy, setIsForgotBusy] = useState(false);
    const [resendSeconds, setResendSeconds] = useState(0);
    const [isVerifyBusy, setIsVerifyBusy] = useState(false);

    useEffect(() => {
        if (resendSeconds <= 0) return;
        const timeoutId = window.setTimeout(
            () => setResendSeconds((seconds) => seconds - 1),
            1000
        );
        return () => window.clearTimeout(timeoutId);
    }, [resendSeconds]);

    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 2500);

        detectCountryFromIp(controller.signal).then((detected) => {
            if (cancelled) return;
            setIsDetectingCountry(false);
            if (controller.signal.aborted || hasUserEditedPhoneRef.current) {
                return;
            }
            setSelectedCountry(detected);
            setDialDigits(detected.dialCode);
            setNationalDigits((prev) =>
                prev.slice(0, detected.groups.reduce((a, b) => a + b, 0))
            );
        });

        return () => {
            cancelled = true;
            window.clearTimeout(timeoutId);
            controller.abort();
        };
    }, []);

    const activeGroups = selectedCountry?.groups ?? DEFAULT_PHONE_GROUPS;
    const maxNationalDigits = activeGroups.reduce((a, b) => a + b, 0);
    const formattedNationalValue = formatSpacedDigits(
        nationalDigits,
        activeGroups
    );

    const minNationalDigits = selectedCountry?.minDigits ?? 7;
    const isPhoneReady =
        dialDigits.length >= 1 && nationalDigits.length >= minNationalDigits;

    const isJoinIdentifierReady =
        identifierKind === "phone" ? isPhoneReady : isValidEmail(email);

    const isJoinAllowed = isJoinIdentifierReady && password.length >= 8;

    const isSignInLookupAllowed =
        identifierKind === "phone" ? isPhoneReady : isValidEmail(email);

    const isSignInPasswordAllowed =
        isSignInLookupAllowed && password.trim().length > 0;

    const isPrimaryAllowed =
        mode === "join"
            ? isJoinAllowed
            : !accountRecognized
                ? isSignInLookupAllowed
                : isSignInPasswordAllowed;

    function resetIdentifierState() {
        setAccountRecognized(false);
        setPassword("");
        setShowPassword(false);
        setCountryMenuOpen(false);
        setStatusMessage(null);
    }

    function switchMode(nextMode: AuthMode) {
        if (nextMode === mode || isPending) return;
        setPendingMode(nextMode);
        setChannel("credentials");
        setForgotStep("request");
        setIdentifierKind(AUTH_PHONE_ENABLED ? "phone" : "email");
        resetIdentifierState();
        startTransition(() => {
            router.push(nextMode === "join" ? "/join" : "/signin");
        });
    }

    function switchChannel(nextChannel: AuthChannel) {
        setCountryMenuOpen(false);
        setStatusMessage(null);
        setChannel(nextChannel);
    }

    function toggleIdentifierKind() {
        resetIdentifierState();
        setIdentifierKind((prev) => (prev === "phone" ? "email" : "phone"));
    }

    function handleNationalChange(raw: string) {
        hasUserEditedPhoneRef.current = true;
        setIsDetectingCountry(false);
        const trimmed = raw.trim();

        if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
            const allDigits = trimmed.replace(/^00/, "").replace(/\D/g, "");
            const matched = matchCountryByDialDigits(allDigits);
            if (matched) {
                setSelectedCountry(matched);
                setDialDigits(matched.dialCode);
                const rest = allDigits
                    .slice(matched.dialCode.length)
                    .slice(0, matched.groups.reduce((a, b) => a + b, 0));
                setNationalDigits(rest);
                if (accountRecognized) {
                    setAccountRecognized(false);
                    setPassword("");
                }
                return;
            }
        }

        const cleanNational = raw.replace(/\D/g, "").slice(0, maxNationalDigits);
        setNationalDigits(cleanNational);

        if (accountRecognized) {
            setAccountRecognized(false);
            setPassword("");
        }
    }

    function handleSelectCountry(country: CountryOption) {
        hasUserEditedPhoneRef.current = true;
        setIsDetectingCountry(false);
        setSelectedCountry(country);
        setDialDigits(country.dialCode);
        setNationalDigits((prev) =>
            prev.slice(0, country.groups.reduce((a, b) => a + b, 0))
        );
        setCountryMenuOpen(false);
        nationalInputRef.current?.focus();
    }

    function errorText(error: AuthError) {
        if (error?.status === 429) return t("errors.tooManyRequests");
        switch (error?.code) {
            case "INVALID_EMAIL_OR_PASSWORD":
                return t("errors.invalidCredentials");
            case "INVALID_OTP":
            case "OTP_EXPIRED":
            case "TOO_MANY_ATTEMPTS":
                return t("errors.invalidCode");
            case "PASSWORD_TOO_SHORT":
                return t("errors.passwordTooShort");
            default:
                return t("errors.generic");
        }
    }

    /** Opens the one-time-code screen for the email being confirmed. */
    function showVerifyStep(address: string) {
        switchChannel("verify");
        setResendSeconds(RESEND_COOLDOWN_SECONDS);
        setStatusMessage(
            t("status.verifyCodeSent", { identifier: isolate(address) })
        );
    }

    function handleAccountLookup() {
        setStatusMessage(null);
        if (!isSignInLookupAllowed) return;

        // Deliberately no server call: asking "does this account exist?" would let anyone probe for members.
        // Wrong email or password is reported only after the password is submitted.
        setCountryMenuOpen(false);
        setAccountRecognized(true);
    }

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setStatusMessage(null);
        setCountryMenuOpen(false);

        if (!isPrimaryAllowed || isSubmitting || isCheckingAccount) {
            return;
        }

        if (mode === "join") {
            setIsSubmitting(true);
            try {
                const address = email.trim().toLowerCase();
                const { error } = await authClient.signUp.email({
                    email: address,
                    password,
                    // The real name and handle are chosen in onboarding.
                    name: address.split("@")[0],
                });
                if (error) {
                    setStatusMessage(errorText(error));
                    return;
                }
                // Same screen whether the address was new or already registered: the owner is told by email.
                setPassword("");
                showVerifyStep(address);
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        if (!accountRecognized) {
            await handleAccountLookup();
            return;
        }

        setIsSubmitting(true);
        try {
            const address = email.trim().toLowerCase();
            const { error } = await authClient.signIn.email({ email: address, password });
            if (error?.code === "EMAIL_NOT_VERIFIED") {
                await authClient.emailOtp.sendVerificationOtp({
                    email: address,
                    type: "email-verification",
                });
                setPassword("");
                showVerifyStep(address);
                return;
            }
            if (error) {
                setStatusMessage(errorText(error));
                return;
            }
            router.replace("/explore");
            router.refresh();
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleVerifyEmailCode(code: string) {
        if (isVerifyBusy) return;
        setStatusMessage(null);
        setIsVerifyBusy(true);
        try {
            const { error } = await authClient.emailOtp.verifyEmail({
                email: email.trim().toLowerCase(),
                otp: code,
            });
            if (error) {
                setStatusMessage(errorText(error));
                return;
            }
            // Verifying also signs the user in.
            router.replace("/explore");
            router.refresh();
        } finally {
            setIsVerifyBusy(false);
        }
    }

    async function handleResendVerification() {
        if (isVerifyBusy) return;
        setStatusMessage(null);
        setIsVerifyBusy(true);
        try {
            const address = email.trim().toLowerCase();
            const { error } = await authClient.emailOtp.sendVerificationOtp({
                email: address,
                type: "email-verification",
            });
            if (error) {
                setStatusMessage(errorText(error));
                return;
            }
            setResendSeconds(RESEND_COOLDOWN_SECONDS);
            setStatusMessage(
                t("status.verifyCodeSent", { identifier: isolate(address) })
            );
        } finally {
            setIsVerifyBusy(false);
        }
    }

    function closeVerify() {
        setResendSeconds(0);
        switchChannel("credentials");
    }

    function handleThirdPartyProvider(provider: ThirdPartyProvider) {
        // TODO: start the real OAuth flow for `provider`
        setStatusMessage(
            t("status.providerReady", {
                provider: THIRD_PARTY_PROVIDER_LABELS[provider],
            })
        );
    }

    const identifierDisplay =
        identifierKind === "phone"
            ? `+${dialDigits} ${formattedNationalValue}`
            : email.trim();

    function openForgotPassword() {
        setForgotStep("request");
        setResendSeconds(0);
        switchChannel("forgot");
    }

    function closeForgotPassword() {
        setForgotStep("request");
        setResendSeconds(0);
        switchChannel("credentials");
    }

    async function handleSendResetCode() {
        if (isForgotBusy) return;
        setStatusMessage(null);
        setIsForgotBusy(true);
        try {
            // Succeeds for unknown addresses too (no way to probe for members); the code only arrives if it exists.
            const { error } = await authClient.emailOtp.requestPasswordReset({
                email: email.trim().toLowerCase(),
            });
            if (error) {
                setStatusMessage(errorText(error));
                return;
            }
            setForgotStep("code");
            setResendSeconds(RESEND_COOLDOWN_SECONDS);
            setStatusMessage(
                t("status.resetCodeSent", { identifier: isolate(identifierDisplay) })
            );
        } finally {
            setIsForgotBusy(false);
        }
    }

    async function handleVerifyCode(code: string) {
        if (isForgotBusy) return;
        setStatusMessage(null);
        setIsForgotBusy(true);
        try {
            const { error } = await authClient.emailOtp.checkVerificationOtp({
                email: email.trim().toLowerCase(),
                type: "forget-password",
                otp: code,
            });
            if (error) {
                setStatusMessage(errorText(error));
                return;
            }
            setForgotStep("password");
        } finally {
            setIsForgotBusy(false);
        }
    }

    async function handleConfirmReset(code: string, newPassword: string) {
        if (isForgotBusy) return;
        setStatusMessage(null);
        setIsForgotBusy(true);
        try {
            const { error } = await authClient.emailOtp.resetPassword({
                email: email.trim().toLowerCase(),
                otp: code,
                password: newPassword,
            });
            if (error) {
                setStatusMessage(errorText(error));
                return;
            }
            setPassword("");
            setForgotStep("request");
            switchChannel("credentials");
            setStatusMessage(t("status.passwordUpdated"));
        } finally {
            setIsForgotBusy(false);
        }
    }

    const canShowProviderToggle = !(mode === "signin" && accountRecognized);
    const isFieldLocked = mode === "signin" && accountRecognized;
    const isSubmitDisallowed =
        !isPrimaryAllowed || isSubmitting || isCheckingAccount;

    const title =
        channel === "verify"
            ? t("title.verify")
            : channel === "forgot"
                ? t("title.reset")
                : mode === "join"
                    ? t("title.join")
                    : t("title.signin");

    const subtitle =
        channel === "verify"
            ? t("subtitle.verify", { identifier: isolate(email.trim()) })
            : channel === "forgot"
                ? forgotStep === "request"
                    ? t("subtitle.resetRequest", { identifier: isolate(identifierDisplay) })
                    : forgotStep === "code"
                        ? t("subtitle.resetCode", { identifier: isolate(identifierDisplay) })
                        : t("subtitle.resetPassword")
                : channel === "providers"
                    ? t("subtitle.providers")
                    : mode === "join"
                        ? t("subtitle.join")
                        : accountRecognized
                            ? t("subtitle.signinPassword")
                            : identifierKind === "phone"
                                ? t("subtitle.signinPhone")
                                : t("subtitle.signinEmail");

    const submitLabel =
        mode === "join"
            ? isSubmitting
                ? t("actions.joining")
                : t("actions.continue")
            : !accountRecognized
                ? isCheckingAccount
                    ? t("actions.checking")
                    : t("actions.continue")
                : isSubmitting
                    ? t("actions.signingIn")
                    : t("actions.signIn");

    if (isPending) {
        return <AuthSkeleton mode={pendingMode} />;
    }

    return (
        <MotionConfig reducedMotion="user">
            <div
                className="flex min-h-dvh w-full items-center justify-center bg-neutral-900 px-6 tracking-[-0.015em] text-neutral-100 light:bg-white light:text-neutral-900 lg:px-8"
            >
                <section
                    aria-label={
                        mode === "join" ? t("sectionLabel.join") : t("sectionLabel.signin")
                    }
                    className="relative flex min-h-dvh w-full max-w-md flex-col justify-between bg-transparent py-10"
                >
                    <header className="absolute top-6 start-0 z-30 flex w-full items-center justify-between bg-neutral-900/45 py-2 backdrop-blur-md light:bg-white/60">
                        <Link href="/" className="inline-flex items-center justify-center">
                            <Logo size={16} className="text-neutral-100 light:text-neutral-900" />
                        </Link>
                    </header>

                    <motion.div
                        key={mode}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16, ease: FAST_EASE }}
                        className="my-auto py-12"
                    >
                        <div className="mb-8 space-y-1.5">
                            <h1 className="text-[1.5rem] font-bold leading-tight tracking-[-0.015em] text-neutral-100 light:text-neutral-900">
                                {title}
                            </h1>
                            <p className="text-sm text-neutral-400 grayscale light:text-neutral-600">
                                {subtitle}
                            </p>
                        </div>

                        <AnimatePresence mode="wait" initial={false}>
                            {channel === "credentials" ? (
                                <motion.div
                                    key="credentials-view"
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.12, ease: FAST_EASE }}
                                >
                                    <form onSubmit={handleSubmit} noValidate className="space-y-5">
                                        {identifierKind === "phone" ? (
                                            <SmartPhoneInput
                                                inputId={mode === "join" ? "join-mobile" : "signin-mobile"}
                                                labelText={t("fields.mobile")}
                                                mode={mode}
                                                isLocked={isFieldLocked}
                                                accountRecognized={accountRecognized}
                                                isDetectingCountry={isDetectingCountry}
                                                selectedCountry={selectedCountry}
                                                dialDigits={dialDigits}
                                                formattedNationalValue={formattedNationalValue}
                                                countryMenuOpen={countryMenuOpen}
                                                nationalInputRef={nationalInputRef}
                                                onToggleMenu={() => setCountryMenuOpen((prev) => !prev)}
                                                onSelectCountry={handleSelectCountry}
                                                onNationalChange={handleNationalChange}
                                                onResetIdentifier={resetIdentifierState}
                                                onToggleIdentifierKind={toggleIdentifierKind}
                                            />
                                        ) : (
                                            <div>
                                                <div className="mb-2 flex items-center justify-between">
                                                    <span
                                                        id={mode === "join" ? "join-email-label" : "signin-email-label"}
                                                        className="block text-xs font-medium leading-none text-neutral-300 grayscale select-none light:text-neutral-700"
                                                    >
                                                        {t("fields.email")}
                                                    </span>
                                                    <div className="flex items-center gap-3">
                                                        {mode === "signin" && accountRecognized && (
                                                            <button
                                                                type="button"
                                                                onClick={resetIdentifierState}
                                                                className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900"
                                                            >
                                                                {t("actions.change")}
                                                            </button>
                                                        )}
                                                        {AUTH_PHONE_ENABLED && (
                                                            <button
                                                                type="button"
                                                                onClick={toggleIdentifierKind}
                                                                className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900"
                                                            >
                                                                {t("actions.useMobile")}
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="relative flex h-12 items-center rounded-[12px] border border-neutral-700/80 transition-colors duration-100 light:border-neutral-300 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40">
                                                    <Mail
                                                        size="1rem"
                                                        strokeWidth={2}
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute start-4 text-neutral-400 light:text-neutral-500"
                                                    />
                                                    <input
                                                        id={mode === "join" ? "join-email" : "signin-email"}
                                                        name="email"
                                                        dir="ltr"
                                                        aria-labelledby={mode === "join" ? "join-email-label" : "signin-email-label"}
                                                        type="email"
                                                        autoComplete="email"
                                                        readOnly={isFieldLocked}
                                                        spellCheck={false}
                                                        autoCorrect="off"
                                                        value={email}
                                                        onChange={(e) => {
                                                            setEmail(e.target.value);
                                                            if (accountRecognized) {
                                                                setAccountRecognized(false);
                                                                setPassword("");
                                                            }
                                                        }}
                                                        placeholder={t("fields.emailPlaceholder")}
                                                        style={{ lineHeight: "1.125rem" }}
                                                        className={`h-full w-full rounded-[12px] bg-transparent py-0 pr-4 pl-12 text-sm align-middle focus:outline-none rtl:pr-12 rtl:pl-4 rtl:text-right ${isFieldLocked
                                                            ? "text-neutral-400 grayscale light:text-neutral-500"
                                                            : "text-neutral-100 placeholder:text-neutral-500 placeholder:grayscale light:text-neutral-900 light:placeholder:text-neutral-500"
                                                            }`}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        <AnimatePresence initial={false}>
                                            {(mode === "join" || accountRecognized) && (
                                                <motion.div
                                                    key="password-field"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: "auto" }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    transition={{ duration: 0.14, ease: FAST_EASE }}
                                                    className="-mx-1 -mt-1! mb-4! overflow-hidden px-1 py-1"
                                                >
                                                    <div className="mb-2 flex items-center justify-between">
                                                        <span
                                                            id="auth-password-label"
                                                            className="block text-xs font-medium leading-none text-neutral-300 grayscale select-none light:text-neutral-700"
                                                        >
                                                            {t("fields.password")}
                                                        </span>
                                                        {mode === "signin" && (
                                                            <button
                                                                type="button"
                                                                onClick={openForgotPassword}
                                                                className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200 light:text-neutral-600 light:hover:text-neutral-900"
                                                            >
                                                                {t("actions.forgotPassword")}
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="relative flex h-12 items-center rounded-[12px] border border-neutral-700/80 transition-[border-color] duration-100 ease-out light:border-neutral-300 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40">
                                                        <Lock
                                                            size="1rem"
                                                            strokeWidth={2}
                                                            aria-hidden="true"
                                                            className="pointer-events-none absolute start-4 text-neutral-400 light:text-neutral-500"
                                                        />
                                                        <input
                                                            id="auth-password"
                                                            name="password"
                                                            aria-labelledby="auth-password-label"
                                                            type={showPassword ? "text" : "password"}
                                                            autoComplete={
                                                                mode === "join"
                                                                    ? "new-password"
                                                                    : "current-password"
                                                            }
                                                            autoFocus={mode === "signin" && accountRecognized}
                                                            spellCheck={false}
                                                            autoCorrect="off"
                                                            value={password}
                                                            onChange={(e) => setPassword(e.target.value)}
                                                            placeholder={
                                                                mode === "join"
                                                                    ? t("fields.newPasswordPlaceholder")
                                                                    : t("fields.passwordPlaceholder")
                                                            }
                                                            style={{ lineHeight: "1.125rem" }}
                                                            className="flex h-full w-full items-center rounded-[12px] bg-transparent py-0 pe-12 ps-12 text-sm text-neutral-100 placeholder:text-neutral-500 placeholder:grayscale focus:outline-none light:text-neutral-900 light:placeholder:text-neutral-500"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowPassword((prev) => !prev)}
                                                            aria-label={
                                                                showPassword ? tc("hidePassword") : tc("showPassword")
                                                            }
                                                            className="absolute end-3 inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-neutral-400 grayscale select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200 light:text-neutral-500 light:hover:bg-neutral-100 light:hover:text-neutral-800"
                                                        >
                                                            {showPassword ? (
                                                                <EyeOff size="1rem" strokeWidth={2} />
                                                            ) : (
                                                                <Eye size="1rem" strokeWidth={2} />
                                                            )}
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {statusMessage && (
                                            <p
                                                role="status"
                                                className="rounded-[12px] bg-neutral-800/60 px-4 py-3 text-xs text-neutral-300 grayscale light:bg-neutral-100 light:text-neutral-700"
                                            >
                                                {statusMessage}
                                            </p>
                                        )}

                                        <motion.button
                                            type="submit"
                                            disabled={isSubmitDisallowed}
                                            aria-disabled={isSubmitDisallowed}
                                            whileTap={isSubmitDisallowed ? undefined : { scale: 0.985 }}
                                            transition={{ duration: 0.12, ease: FAST_EASE }}
                                            className={`mt-3 inline-flex h-12 w-full items-center justify-center rounded-[12px] px-6 text-sm font-semibold leading-none select-none transition-colors duration-100 ${isSubmitDisallowed
                                                ? "cursor-not-allowed bg-transparent text-neutral-600 inset-ring-2 inset-ring-neutral-800 grayscale light:text-neutral-400 light:inset-ring-neutral-200"
                                                : "bg-neutral-700 text-neutral-100 hover:bg-neutral-600 active:bg-neutral-800 hover:text-white active:text-neutral-100 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:hover:text-neutral-900 light:active:bg-neutral-500 light:active:text-neutral-950"
                                                }`}
                                        >
                                            {submitLabel}
                                        </motion.button>
                                    </form>

                                    {canShowProviderToggle && (
                                        <div className="mt-4">
                                            <motion.button
                                                type="button"
                                                whileTap={{ scale: 0.985 }}
                                                transition={{ duration: 0.12, ease: FAST_EASE }}
                                                onClick={() => switchChannel("providers")}
                                                className="inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 active:bg-neutral-700/60 hover:text-neutral-200 active:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-100 light:active:bg-neutral-200/70 light:active:text-neutral-900 light:hover:text-neutral-900"
                                            >
                                                {t("actions.continueWithThirdParty")}
                                            </motion.button>
                                        </div>
                                    )}
                                </motion.div>
                            ) : channel === "providers" ? (
                                <ThirdPartyProviders
                                    statusMessage={statusMessage}
                                    onSelectProvider={handleThirdPartyProvider}
                                    onBackToCredentials={() => switchChannel("credentials")}
                                />
                            ) : channel === "verify" ? (
                                <ForgotPassword
                                    step="code"
                                    isBusy={isVerifyBusy}
                                    statusMessage={statusMessage}
                                    resendSeconds={resendSeconds}
                                    onSendCode={handleResendVerification}
                                    onVerifyCode={handleVerifyEmailCode}
                                    onConfirm={() => { }}
                                    onBack={closeVerify}
                                />
                            ) : (
                                <ForgotPassword
                                    step={forgotStep}
                                    isBusy={isForgotBusy}
                                    statusMessage={statusMessage}
                                    resendSeconds={resendSeconds}
                                    onSendCode={handleSendResetCode}
                                    onVerifyCode={handleVerifyCode}
                                    onConfirm={handleConfirmReset}
                                    onBack={closeForgotPassword}
                                />
                            )}
                        </AnimatePresence>
                    </motion.div>

                    <AuthRegistrationFooter
                        mode={mode}
                        year={year}
                        onSwitchMode={switchMode}
                    />
                </section>
            </div>
        </MotionConfig>
    );
}