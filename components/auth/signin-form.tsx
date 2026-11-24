"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, Sparkles } from "lucide-react";
import { SquircleBox } from "@/components/ui/squircle-box";
import { SquircleIcon } from "@/components/ui/squircle-icon";

export function SignInForm() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setStatusMessage(null);

        if (!email.trim() || !password.trim()) {
            setStatusMessage("Please enter both your email address and password.");
            return;
        }

        setIsSubmitting(true);
        try {
            await new Promise((resolve) => setTimeout(resolve, 350));
            setStatusMessage(
                "Credentials format validated. Ready for authentication session integration."
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md"
        >
            <SquircleBox className="p-6 sm:p-8">
                <div className="mb-7 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <SquircleIcon icon={Sparkles} size="md" strokeWidth={1.85} />
                        <div>
                            <p className="text-xs font-medium tracking-wider text-neutral-400 uppercase">
                                Versatile
                            </p>
                            <h1 className="text-xl font-semibold tracking-tight text-neutral-100">
                                Sign In
                            </h1>
                        </div>
                    </div>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-800 bg-neutral-950/80 px-3 py-1.5 text-xs text-neutral-300 transition hover:border-neutral-700 hover:text-white"
                    >
                        <ArrowLeft size={14} strokeWidth={1.85} aria-hidden="true" />
                        <span>Home</span>
                    </Link>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                        <label
                            htmlFor="signin-email"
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
                                id="signin-email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@domain.com"
                                className="h-11 w-full rounded-[14px] border border-neutral-800 bg-neutral-950 pr-3.5 pl-10 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="mb-1.5 flex items-center justify-between">
                            <label
                                htmlFor="signin-password"
                                className="block text-xs font-medium text-neutral-300"
                            >
                                Password
                            </label>
                        </div>
                        <div className="relative flex items-center">
                            <Lock
                                size={17}
                                strokeWidth={1.85}
                                aria-hidden="true"
                                className="pointer-events-none absolute left-3.5 text-neutral-500"
                            />
                            <input
                                id="signin-password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="h-11 w-full rounded-[14px] border border-neutral-800 bg-neutral-950 pr-11 pl-10 text-sm text-neutral-100 placeholder:text-neutral-600 focus:border-neutral-500 focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-neutral-400 transition hover:bg-neutral-900 hover:text-neutral-200"
                            >
                                {showPassword ? (
                                    <EyeOff size={16} strokeWidth={1.85} />
                                ) : (
                                    <Eye size={16} strokeWidth={1.85} />
                                )}
                            </button>
                        </div>
                    </div>

                    {statusMessage && (
                        <p
                            role="status"
                            className="rounded-[12px] border border-neutral-800 bg-neutral-950 px-3.5 py-2.5 text-xs text-neutral-300"
                        >
                            {statusMessage}
                        </p>
                    )}

                    <motion.button
                        type="submit"
                        disabled={isSubmitting}
                        whileTap={{ scale: 0.985 }}
                        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[14px] border border-neutral-200 bg-neutral-100 px-4 text-sm font-medium text-neutral-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <span>{isSubmitting ? "Signing in..." : "Sign In"}</span>
                    </motion.button>
                </form>

                <div className="mt-6 border-t border-neutral-800/80 pt-4 text-center text-xs text-neutral-400">
                    <span>Don&apos;t have an account? </span>
                    <Link
                        href="/join"
                        className="font-medium text-neutral-200 underline-offset-4 hover:underline"
                    >
                        Join
                    </Link>
                </div>
            </SquircleBox>
        </motion.div>
    );
}