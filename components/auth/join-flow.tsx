"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
    ArrowLeft,
    ArrowRight,
    AtSign,
    Briefcase,
    Eye,
    EyeOff,
    Lock,
    Mail,
    ShieldCheck,
    Sparkles,
    User,
    UserCheck,
} from "lucide-react";
import { SquircleBox } from "@/components/ui/squircle-box";
import { SquircleIcon } from "@/components/ui/squircle-icon";

export type JoinRole = "talent" | "manager" | "viewer";

type RoleOption = {
    id: JoinRole;
    title: string;
    description: string;
    permissionSummary: string;
    icon: typeof Sparkles;
};

const ROLE_OPTIONS: RoleOption[] = [
    {
        id: "talent",
        title: "Talent",
        description: "Publish work, build a structured portfolio, and get discovered.",
        permissionSummary: "Publish works, manage portfolio, and receive inquiries",
        icon: Sparkles,
    },
    {
        id: "manager",
        title: "Manager",
        description: "Scout talent, organize rosters, and coordinate opportunities.",
        permissionSummary: "Scout talent, curate rosters, and coordinate inquiries",
        icon: Briefcase,
    },
    {
        id: "viewer",
        title: "Viewer",
        description: "Explore curated feeds, follow creators, and save favorites.",
        permissionSummary: "Browse feeds, follow creators, and save collections",
        icon: Eye,
    },
];

const TOTAL_STEPS = 3;

function normalizeUsername(raw: string): string {
    return raw
        .toLowerCase()
        .replace(/^@+/, "")
        .replace(/[^a-z0-9_-]/g, "");
}

export function JoinFlow() {
    const [step, setStep] = useState<number>(1);
    const [selectedRole, setSelectedRole] = useState<JoinRole | null>(null);

    const [fullName, setFullName] = useState("");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const activeRole =
        ROLE_OPTIONS.find((item) => item.id === selectedRole) ?? null;

    function validateStepTwo(): boolean {
        const cleanUsername = normalizeUsername(username);
        if (!fullName.trim() || !cleanUsername || !email.trim() || !password.trim()) {
            setFormError("Please complete all required fields.");
            return false;
        }
        if (cleanUsername.length < 3) {
            setFormError("Username must be at least 3 characters.");
            return false;
        }
        if (password.length < 8) {
            setFormError("Password must be at least 8 characters.");
            return false;
        }
        setFormError(null);
        return true;
    }

    function handleContinue() {
        if (step === 1) {
            if (!selectedRole) return;
            setFormError(null);
            setStep(2);
            return;
        }

        if (step === 2) {
            if (!validateStepTwo()) return;
            setStep(3);
        }
    }

    function handleStepTwoSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!validateStepTwo()) return;
        setStep(3);
    }

    function handleBack() {
        if (step === 1) return;
        setFormError(null);
        setStep((prev) => Math.max(prev - 1, 1));
    }

    return (
        <div className="relative flex min-h-dvh w-full flex-col justify-between bg-neutral-950 px-6 py-7 tracking-[-0.02em] text-neutral-100 sm:px-10 sm:py-9">
            {/* Top bar: brand mark on left, back / sign-in action on right */}
            <header className="flex w-full items-center justify-between gap-6">
                <Link
                    href="/"
                    className="flex items-center gap-2.5 rounded-[14px] border border-neutral-800/80 bg-transparent px-3.5 py-2 transition hover:border-neutral-700"
                >
                    <SquircleIcon
                        icon={Sparkles}
                        size="sm"
                        strokeWidth={1.85}
                        className="border-neutral-800/80 bg-transparent text-neutral-200"
                    />
                    <span className="text-xs font-semibold tracking-[0.06em] text-neutral-200 uppercase">
                        Versatile
                    </span>
                </Link>

                <div>
                    {step > 1 ? (
                        <button
                            type="button"
                            onClick={handleBack}
                            className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-800/80 bg-transparent px-3 py-1.5 text-xs text-neutral-300 transition hover:border-neutral-700 hover:text-white"
                        >
                            <span>Back</span>
                            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                    ) : (
                        <Link
                            href="/signin"
                            className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-800/80 bg-transparent px-3 py-1.5 text-xs text-neutral-300 transition hover:border-neutral-700 hover:text-white"
                        >
                            <span>Sign In</span>
                            <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                        </Link>
                    )}
                </div>
            </header>

            {/* Center workspace */}
            <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center py-8">
                {step === 1 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-8"
                    >
                        <div className="max-w-xl space-y-2">
                            <p className="text-xs font-medium tracking-[0.04em] text-neutral-400 uppercase">
                                Account Setup
                            </p>
                            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-neutral-100">
                                Choose how you want to join
                            </h1>
                            <p className="text-sm text-neutral-400">
                                Select the role that best matches your activity on Versatile.
                            </p>
                        </div>

                        <div
                            role="radiogroup"
                            aria-label="Account role"
                            className="grid grid-cols-1 gap-4 md:grid-cols-3"
                        >
                            {ROLE_OPTIONS.map((role) => {
                                const Icon = role.icon;
                                const isSelected = selectedRole === role.id;

                                return (
                                    <button
                                        key={role.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={isSelected}
                                        onClick={() => setSelectedRole(role.id)}
                                        className="text-left focus:outline-none"
                                    >
                                        <SquircleBox
                                            interactive
                                            className={`flex h-full flex-col justify-between gap-6 p-6 transition-colors ${isSelected
                                                ? "border-neutral-200 bg-neutral-900/35"
                                                : "border-neutral-800/80 bg-transparent hover:border-neutral-700"
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <SquircleIcon
                                                    icon={Icon}
                                                    size="md"
                                                    strokeWidth={1.85}
                                                    className={
                                                        isSelected
                                                            ? "border-neutral-300 bg-neutral-100/10 text-white"
                                                            : "border-neutral-800/80 bg-transparent text-neutral-300"
                                                    }
                                                />
                                                {isSelected && (
                                                    <UserCheck
                                                        size={16}
                                                        strokeWidth={1.85}
                                                        className="text-neutral-200"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <h2 className="text-base font-semibold text-neutral-100">
                                                    {role.title}
                                                </h2>
                                                <p className="text-xs leading-relaxed text-neutral-400">
                                                    {role.description}
                                                </p>
                                            </div>
                                        </SquircleBox>
                                    </button>
                                );
                            })}
                        </div>
                    </motion.div>
                )}

                {step === 2 && activeRole && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="mx-auto w-full max-w-lg"
                    >
                        <SquircleBox className="border-neutral-800/85 bg-neutral-950/60 p-6 sm:p-8">
                            {/* Account type and permissions header inside the form box */}
                            <div className="mb-6 flex items-start justify-between gap-4 border-b border-neutral-800/80 pb-5">
                                <div className="space-y-1">
                                    <div className="inline-flex items-center gap-2 text-xs font-medium text-neutral-300">
                                        <ShieldCheck
                                            size={15}
                                            strokeWidth={1.85}
                                            className="text-neutral-300"
                                            aria-hidden="true"
                                        />
                                        <span>Account Type: {activeRole.title}</span>
                                    </div>
                                    <p className="text-xs text-neutral-400">
                                        Permissions: {activeRole.permissionSummary}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="shrink-0 rounded-[10px] border border-neutral-800/80 bg-transparent px-2.5 py-1 text-xs text-neutral-300 transition hover:border-neutral-700 hover:text-white"
                                >
                                    Change
                                </button>
                            </div>

                            <form onSubmit={handleStepTwoSubmit} noValidate className="space-y-4">
                                <div>
                                    <label
                                        htmlFor="join-name"
                                        className="mb-1.5 block text-xs font-medium text-neutral-300"
                                    >
                                        Full Name
                                    </label>
                                    <div className="relative flex items-center">
                                        <User
                                            size={17}
                                            strokeWidth={1.85}
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3.5 text-neutral-500"
                                        />
                                        <input
                                            id="join-name"
                                            name="name"
                                            type="text"
                                            autoComplete="name"
                                            required
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            placeholder="Full name"
                                            className="h-11 w-full rounded-[14px] border border-neutral-800/90 bg-transparent pr-3.5 pl-10 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="join-username"
                                        className="mb-1.5 block text-xs font-medium text-neutral-300"
                                    >
                                        Username
                                    </label>
                                    <div className="relative flex items-center">
                                        <AtSign
                                            size={17}
                                            strokeWidth={1.85}
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3.5 text-neutral-500"
                                        />
                                        <input
                                            id="join-username"
                                            name="username"
                                            type="text"
                                            autoComplete="username"
                                            required
                                            value={username}
                                            onChange={(e) =>
                                                setUsername(normalizeUsername(e.target.value))
                                            }
                                            placeholder="username"
                                            className="h-11 w-full rounded-[14px] border border-neutral-800/90 bg-transparent pr-3.5 pl-10 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="join-email"
                                        className="mb-1.5 block text-xs font-medium text-neutral-300"
                                    >
                                        Email Address
                                    </label>
                                    <div className="relative flex items-center">
                                        <Mail
                                            size={17}
                                            strokeWidth={1.85}
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3.5 text-neutral-500"
                                        />
                                        <input
                                            id="join-email"
                                            name="email"
                                            type="email"
                                            autoComplete="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="name@domain.com"
                                            className="h-11 w-full rounded-[14px] border border-neutral-800/90 bg-transparent pr-3.5 pl-10 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="join-password"
                                        className="mb-1.5 block text-xs font-medium text-neutral-300"
                                    >
                                        Password
                                    </label>
                                    <div className="relative flex items-center">
                                        <Lock
                                            size={17}
                                            strokeWidth={1.85}
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3.5 text-neutral-500"
                                        />
                                        <input
                                            id="join-password"
                                            name="password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="new-password"
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="At least 8 characters"
                                            className="h-11 w-full rounded-[14px] border border-neutral-800/90 bg-transparent pr-11 pl-10 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label={
                                                showPassword ? "Hide password" : "Show password"
                                            }
                                            className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-neutral-400 transition hover:bg-neutral-900/70 hover:text-neutral-200"
                                        >
                                            {showPassword ? (
                                                <EyeOff size={16} strokeWidth={1.85} />
                                            ) : (
                                                <Eye size={16} strokeWidth={1.85} />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {formError && (
                                    <p
                                        role="alert"
                                        className="rounded-[12px] border border-neutral-800/90 bg-transparent px-3.5 py-2.5 text-xs text-neutral-300"
                                    >
                                        {formError}
                                    </p>
                                )}
                            </form>
                        </SquircleBox>
                    </motion.div>
                )}

                {step === 3 && activeRole && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="mx-auto w-full max-w-lg"
                    >
                        <SquircleBox className="border-neutral-800/85 bg-neutral-950/60 p-6 sm:p-8">
                            <div className="space-y-2">
                                <p className="text-xs font-medium text-neutral-400 uppercase">
                                    Review & Confirm
                                </p>
                                <h2 className="text-[24px] font-semibold tracking-[-0.02em] text-neutral-100">
                                    Account Summary
                                </h2>
                                <p className="text-sm text-neutral-400">
                                    Role: {activeRole.title} — @{normalizeUsername(username)}
                                </p>
                            </div>
                        </SquircleBox>
                    </motion.div>
                )}
            </main>

            {/* Bottom bar: step counter on left, action button aligned to right in LTR */}
            <footer className="flex w-full items-center justify-between border-t border-neutral-900 pt-5">
                <div className="flex items-center gap-3 text-xs text-neutral-400">
                    <span className="font-mono text-neutral-200">
                        0{step} / 0{TOTAL_STEPS}
                    </span>
                    <span>
                        {step === 1
                            ? "Select Role"
                            : step === 2
                                ? "Account Details"
                                : "Confirmation"}
                    </span>
                </div>

                <motion.button
                    type="button"
                    onClick={handleContinue}
                    disabled={!selectedRole && step === 1}
                    whileTap={{ scale: 0.985 }}
                    className="inline-flex h-[36px] items-center gap-2 rounded-full border border-neutral-200 bg-neutral-100 px-8 text-xs font-semibold text-neutral-950 transition hover:bg-white disabled:cursor-not-allowed disabled:border-neutral-800 disabled:bg-transparent disabled:text-neutral-600"
                >
                    <span>{step === TOTAL_STEPS ? "Complete" : "Continue"}</span>
                </motion.button>
            </footer>
        </div>
    );
}