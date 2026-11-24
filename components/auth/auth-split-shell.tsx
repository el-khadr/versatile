"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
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
import { SmartPhoneInput } from "@/components/auth/smart-phone-input";
import { ThirdPartyProviders } from "@/components/auth/third-party-providers";
import { AuthRegistrationFooter } from "@/components/auth/auth-registration-footer";

type AuthMode = "join" | "signin";
type AuthChannel = "credentials" | "providers";
type IdentifierKind = "phone" | "email";

type AuthSplitShellProps = {
    initialMode?: AuthMode;
    sideOn?: "left" | "right";
    year?: number;
};

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

export function AuthSplitShell({
    initialMode = "join",
    year = 2026,
}: AuthSplitShellProps) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const mode = initialMode;

    const [channel, setChannel] = useState<AuthChannel>("credentials");
    const [identifierKind, setIdentifierKind] = useState<IdentifierKind>("phone");

    const [selectedCountry, setSelectedCountry] = useState<CountryOption | null>(
        FALLBACK_COUNTRY
    );
    const [dialDigits, setDialDigits] = useState(FALLBACK_COUNTRY.dialCode);
    const [nationalDigits, setNationalDigits] = useState("");
    const [countryMenuOpen, setCountryMenuOpen] = useState(false);

    const nationalInputRef = useRef<HTMLInputElement | null>(null);
    const hasUserEditedPhoneRef = useRef(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [accountRecognized, setAccountRecognized] = useState(false);
    const [isCheckingAccount, setIsCheckingAccount] = useState(false);

    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 2500);

        detectCountryFromIp(controller.signal).then((detected) => {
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

    const isPhoneReady =
        dialDigits.length >= 1 && nationalDigits.length >= 7;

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
        setChannel("credentials");
        setIdentifierKind("phone");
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

    function handleDialChange(raw: string) {
        hasUserEditedPhoneRef.current = true;
        const cleanDial = raw.replace(/\D/g, "").slice(0, 4);
        setDialDigits(cleanDial);

        const matched = matchCountryByDialDigits(cleanDial);
        setSelectedCountry(matched);

        if (matched && cleanDial === matched.dialCode) {
            nationalInputRef.current?.focus();
        }

        if (accountRecognized) {
            setAccountRecognized(false);
            setPassword("");
        }
    }

    function handleNationalChange(raw: string) {
        hasUserEditedPhoneRef.current = true;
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
        setSelectedCountry(country);
        setDialDigits(country.dialCode);
        setNationalDigits((prev) =>
            prev.slice(0, country.groups.reduce((a, b) => a + b, 0))
        );
        setCountryMenuOpen(false);
        nationalInputRef.current?.focus();
    }

    async function handleAccountLookup() {
        setStatusMessage(null);
        if (!isSignInLookupAllowed) return;

        setIsCheckingAccount(true);
        try {
            await new Promise((resolve) => setTimeout(resolve, 280));
            setCountryMenuOpen(false);
            setAccountRecognized(true);
        } finally {
            setIsCheckingAccount(false);
        }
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
                await new Promise((resolve) => setTimeout(resolve, 350));
                const contactLabel =
                    identifierKind === "phone"
                        ? `+${dialDigits} ${formattedNationalValue}`
                        : email.trim();
                setStatusMessage(`Joined (${contactLabel}).`);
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
            await new Promise((resolve) => setTimeout(resolve, 350));
            setStatusMessage("Signed in successfully.");
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleThirdPartyProvider(provider: "apple" | "google") {
        setStatusMessage(
            provider === "apple"
                ? "Third-party provider ready: Apple."
                : "Third-party provider ready: Google."
        );
    }

    const canShowProviderToggle = !(mode === "signin" && accountRecognized);
    const isFieldLocked = mode === "signin" && accountRecognized;
    const isSubmitDisallowed =
        !isPrimaryAllowed || isSubmitting || isCheckingAccount;

    return (
        <div
            dir="ltr"
            className="flex min-h-dvh w-full items-center justify-center bg-neutral-950 px-6 tracking-[-0.015em] text-neutral-100 lg:px-8"
        >
            {/* Centered auth container capped at 448px max width */}
            <section
                aria-label={mode === "join" ? "Join Versatile" : "Sign in to Versatile"}
                className="relative flex min-h-dvh w-full max-w-[448px] flex-col justify-between bg-transparent py-10"
            >
                {/* Absolute transparent blurred logo header */}
                <header className="absolute top-6 left-0 z-30 flex w-full items-center bg-neutral-950/45 py-2 backdrop-blur-md">
                    <Link href="/" className="inline-flex items-center justify-center">
                        <Logo size={16} className="text-neutral-100" />
                    </Link>
                </header>

                {/* Form body */}
                <motion.div
                    key={mode}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: FAST_EASE }}
                    className="my-auto py-12"
                >
                    <div className="mb-8 space-y-1.5">
                        <h1 className="text-[24px] font-bold leading-tight tracking-[-0.015em] text-neutral-100">
                            {mode === "join" ? "Join" : "Sign in"}
                        </h1>
                        <p className="text-sm text-neutral-400 grayscale">
                            {channel === "providers"
                                ? "Continue with a third-party provider."
                                : mode === "join"
                                    ? "Choose mobile or email to join Versatile."
                                    : accountRecognized
                                        ? "Enter your password to continue."
                                        : identifierKind === "phone"
                                            ? "Enter your mobile number to identify your account."
                                            : "Enter your email to identify your account."}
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
                                            labelText="Mobile"
                                            mode={mode}
                                            isLocked={isFieldLocked}
                                            accountRecognized={accountRecognized}
                                            selectedCountry={selectedCountry}
                                            dialDigits={dialDigits}
                                            formattedNationalValue={formattedNationalValue}
                                            countryMenuOpen={countryMenuOpen}
                                            nationalInputRef={nationalInputRef}
                                            onToggleMenu={() => setCountryMenuOpen((prev) => !prev)}
                                            onSelectCountry={handleSelectCountry}
                                            onDialChange={handleDialChange}
                                            onNationalChange={handleNationalChange}
                                            onResetIdentifier={resetIdentifierState}
                                            onToggleIdentifierKind={toggleIdentifierKind}
                                        />
                                    ) : (
                                        <div>
                                            <div className="mb-2 flex items-center justify-between">
                                                <label
                                                    htmlFor={
                                                        mode === "join" ? "join-email" : "signin-email"
                                                    }
                                                    className="block text-xs font-medium leading-none text-neutral-300 grayscale select-none"
                                                >
                                                    Email
                                                </label>
                                                <div className="flex items-center gap-3">
                                                    {mode === "signin" && accountRecognized && (
                                                        <button
                                                            type="button"
                                                            onClick={resetIdentifierState}
                                                            className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200"
                                                        >
                                                            Change
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={toggleIdentifierKind}
                                                        className="text-xs leading-none text-neutral-400 grayscale select-none transition-colors duration-100 hover:text-neutral-200"
                                                    >
                                                        Use mobile
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="relative flex h-12 items-center rounded-[12px] border border-neutral-800/80 transition-colors duration-100 hover:border-neutral-700/80 focus-within:border-neutral-600/80">
                                                <Mail
                                                    size={16}
                                                    strokeWidth={2}
                                                    aria-hidden="true"
                                                    className="pointer-events-none absolute left-4 text-neutral-500"
                                                />
                                                <input
                                                    id={
                                                        mode === "join" ? "join-email" : "signin-email"
                                                    }
                                                    name="email"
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
                                                    placeholder="name@domain.com"
                                                    className={`flex h-full w-full items-center rounded-[12px] bg-transparent py-0 pr-4 pl-12 text-sm leading-[1] focus:outline-none ${isFieldLocked
                                                        ? "text-neutral-400 grayscale"
                                                        : "text-neutral-100 placeholder:text-neutral-600 placeholder:grayscale"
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
                                                className="overflow-hidden"
                                            >
                                                <label
                                                    htmlFor="auth-password"
                                                    className="mb-2 block text-xs font-medium leading-none text-neutral-300 grayscale select-none"
                                                >
                                                    Password
                                                </label>
                                                <div className="relative flex h-12 items-center rounded-[12px] border border-neutral-800/80 transition-[border-color] duration-100 ease-out hover:border-neutral-700/80 focus-within:border-neutral-600/80">
                                                    <Lock
                                                        size={16}
                                                        strokeWidth={2}
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute left-4 text-neutral-500"
                                                    />
                                                    <input
                                                        id="auth-password"
                                                        name="password"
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
                                                                ? "At least 8 characters"
                                                                : "Enter password"
                                                        }
                                                        className="flex h-full w-full items-center rounded-[12px] bg-transparent py-0 pr-12 pl-12 text-sm leading-[1] text-neutral-100 placeholder:text-neutral-600 placeholder:grayscale focus:outline-none"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowPassword((prev) => !prev)}
                                                        aria-label={
                                                            showPassword ? "Hide password" : "Show password"
                                                        }
                                                        className="absolute right-3 inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-neutral-400 grayscale select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200"
                                                    >
                                                        {showPassword ? (
                                                            <EyeOff size={16} strokeWidth={2} />
                                                        ) : (
                                                            <Eye size={16} strokeWidth={2} />
                                                        )}
                                                    </button>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {statusMessage && (
                                        <p
                                            role="status"
                                            className="rounded-[12px] bg-neutral-900/50 px-4 py-3 text-xs text-neutral-300 grayscale"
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
                                            ? "cursor-not-allowed bg-neutral-900/24 text-neutral-600 grayscale"
                                            : "bg-neutral-800 text-neutral-100 hover:bg-neutral-700 active:bg-neutral-800 hover:text-white active:text-neutral-100"
                                            }`}
                                    >
                                        {mode === "join"
                                            ? isSubmitting
                                                ? "Joining..."
                                                : "Continue"
                                            : !accountRecognized
                                                ? isCheckingAccount
                                                    ? "Checking..."
                                                    : "Continue"
                                                : isSubmitting
                                                    ? "Signing in..."
                                                    : "Sign In"}
                                    </motion.button>
                                </form>

                                {canShowProviderToggle && (
                                    <div className="mt-4">
                                        <motion.button
                                            type="button"
                                            whileTap={{ scale: 0.985 }}
                                            transition={{ duration: 0.12, ease: FAST_EASE }}
                                            onClick={() => switchChannel("providers")}
                                            className="inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-900/60 active:bg-neutral-800/60 hover:text-neutral-200 active:text-neutral-100"
                                        >
                                            Continue with third-party
                                        </motion.button>
                                    </div>
                                )}
                            </motion.div>
                        ) : (
                            <ThirdPartyProviders
                                statusMessage={statusMessage}
                                onSelectProvider={handleThirdPartyProvider}
                                onBackToCredentials={() => switchChannel("credentials")}
                            />
                        )}
                    </AnimatePresence>
                </motion.div>

                {/* Bottom switcher & Foot Registration */}
                <AuthRegistrationFooter
                    mode={mode}
                    year={year}
                    onSwitchMode={switchMode}
                />
            </section>
        </div>
    );
}