"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import { useTranslations } from "next-intl";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

const CODE_LENGTH = 6;
const MIN_PASSWORD_LENGTH = 8;

export type ForgotPasswordStep = "request" | "code" | "password";

type ForgotPasswordProps = {
    step: ForgotPasswordStep;
    isBusy: boolean;
    statusMessage: string | null;
    /** Seconds left before a new code can be requested (0 = available). */
    resendSeconds: number;
    onSendCode: () => void;
    onVerifyCode: (code: string) => void;
    onConfirm: (code: string, newPassword: string) => void;
    onBack: () => void;
};

const FIELD_WRAPPER =
    "relative flex h-12 items-center rounded-[12px] border border-neutral-700/80 transition-[border-color] duration-100 ease-out light:border-neutral-300 not-focus-within:hover:border-neutral-600/80 focus-within:border-neutral-500/80 focus-within:ring-3 focus-within:ring-neutral-600/40 light:not-focus-within:hover:border-neutral-400 light:focus-within:border-neutral-500 light:focus-within:ring-neutral-400/40";

const FIELD_LABEL =
    "mb-2 block text-xs font-medium leading-none text-neutral-300 grayscale select-none light:text-neutral-700";

const FIELD_ICON =
    "pointer-events-none absolute start-4 text-neutral-400 light:text-neutral-500";

const FIELD_INPUT =
    "flex h-full w-full items-center rounded-[12px] bg-transparent py-0 text-sm text-neutral-100 placeholder:text-neutral-500 placeholder:grayscale focus:outline-none light:text-neutral-900 light:placeholder:text-neutral-500";

const PRIMARY_BUTTON =
    "inline-flex h-12 w-full items-center justify-center rounded-[12px] px-6 text-sm font-semibold leading-none select-none transition-colors duration-100";

const PRIMARY_ENABLED =
    "bg-neutral-700 text-neutral-100 hover:bg-neutral-600 active:bg-neutral-800 hover:text-white active:text-neutral-100 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:hover:text-neutral-900 light:active:bg-neutral-500 light:active:text-neutral-950";

const PRIMARY_DISABLED =
    "cursor-not-allowed bg-transparent text-neutral-600 inset-ring-2 inset-ring-neutral-800 grayscale light:text-neutral-400 light:inset-ring-neutral-200";

const GHOST_BUTTON =
    "inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 active:bg-neutral-700/60 hover:text-neutral-200 active:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-100 light:active:bg-neutral-200/70 light:active:text-neutral-900 light:hover:text-neutral-900";

const INLINE_BUTTON =
    "absolute end-2 inline-flex h-8 items-center justify-center rounded-[8px] px-2.5 text-xs font-medium leading-none tabular-nums text-neutral-300 grayscale select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900 disabled:cursor-default disabled:text-neutral-500 disabled:hover:bg-transparent light:disabled:text-neutral-400 light:disabled:hover:bg-transparent";

const STATUS_BOX =
    "rounded-[12px] bg-neutral-800/60 px-4 py-3 text-xs text-neutral-300 grayscale light:bg-neutral-100 light:text-neutral-700";

export function ForgotPassword({
    step,
    isBusy,
    statusMessage,
    resendSeconds,
    onSendCode,
    onVerifyCode,
    onConfirm,
    onBack,
}: ForgotPasswordProps) {
    const t = useTranslations("ForgotPassword");
    const tc = useTranslations("Common");
    const [code, setCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const canResend = resendSeconds <= 0 && !isBusy;
    const isConfirmDisabled = newPassword.length < MIN_PASSWORD_LENGTH || isBusy;

    function handleCodeChange(raw: string) {
        const next = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
        setCode(next);
        // The new-password step opens only once all 6 digits are confirmed.
        if (next.length === CODE_LENGTH && !isBusy) onVerifyCode(next);
    }

    function handleResend() {
        if (!canResend) return;
        setCode("");
        onSendCode();
    }

    function handleConfirm(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (isConfirmDisabled) return;
        onConfirm(code, newPassword);
    }

    return (
        <motion.div
            key="forgot-view"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.12, ease: FAST_EASE }}
            className="space-y-5"
        >
            {step === "request" && (
                <motion.button
                    type="button"
                    disabled={isBusy}
                    aria-disabled={isBusy}
                    whileTap={isBusy ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.12, ease: FAST_EASE }}
                    onClick={onSendCode}
                    className={`${PRIMARY_BUTTON} ${isBusy ? PRIMARY_DISABLED : PRIMARY_ENABLED}`}
                >
                    {isBusy ? t("sending") : t("sendCode")}
                </motion.button>
            )}

            {step === "code" && (
                <div>
                    <span id="reset-code-label" className={FIELD_LABEL}>
                        {t("codeLabel")}
                    </span>
                    <div className={FIELD_WRAPPER}>
                        <KeyRound
                            size="1rem"
                            strokeWidth={2}
                            aria-hidden="true"
                            className={FIELD_ICON}
                        />
                        <input
                            id="reset-code"
                            name="code"
                            aria-labelledby="reset-code-label"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            dir="ltr"
                            autoFocus
                            readOnly={isBusy}
                            spellCheck={false}
                            autoCorrect="off"
                            maxLength={CODE_LENGTH}
                            value={code}
                            onChange={(e) => handleCodeChange(e.target.value)}
                            placeholder={t("codePlaceholder")}
                            style={{ lineHeight: "1.125rem" }}
                            className={`${FIELD_INPUT} pr-32 pl-12 rtl:pr-12 rtl:pl-32 rtl:text-right font-mono tracking-[0.14em]`}
                        />
                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={!canResend}
                            className={INLINE_BUTTON}
                        >
                            {resendSeconds > 0
                                ? t("resendIn", { seconds: String(resendSeconds) })
                                : t("resend")}
                        </button>
                    </div>
                </div>
            )}

            {step === "password" && (
                <form onSubmit={handleConfirm} noValidate className="space-y-5">
                    <div>
                        <span id="reset-password-label" className={FIELD_LABEL}>
                            {t("newPassword")}
                        </span>
                        <div className={FIELD_WRAPPER}>
                            <Lock
                                size="1rem"
                                strokeWidth={2}
                                aria-hidden="true"
                                className={FIELD_ICON}
                            />
                            <input
                                id="reset-password"
                                name="new-password"
                                aria-labelledby="reset-password-label"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                autoFocus
                                spellCheck={false}
                                autoCorrect="off"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder={t("newPasswordPlaceholder")}
                                style={{ lineHeight: "1.125rem" }}
                                className={`${FIELD_INPUT} pe-12 ps-12`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? tc("hidePassword") : tc("showPassword")}
                                className="absolute end-3 inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-neutral-400 grayscale select-none transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-200 light:text-neutral-500 light:hover:bg-neutral-100 light:hover:text-neutral-800"
                            >
                                {showPassword ? (
                                    <EyeOff size="1rem" strokeWidth={2} />
                                ) : (
                                    <Eye size="1rem" strokeWidth={2} />
                                )}
                            </button>
                        </div>
                    </div>

                    {statusMessage && (
                        <p role="status" className={STATUS_BOX}>
                            {statusMessage}
                        </p>
                    )}

                    <motion.button
                        type="submit"
                        disabled={isConfirmDisabled}
                        aria-disabled={isConfirmDisabled}
                        whileTap={isConfirmDisabled ? undefined : { scale: 0.985 }}
                        transition={{ duration: 0.12, ease: FAST_EASE }}
                        className={`mt-3 ${PRIMARY_BUTTON} ${isConfirmDisabled ? PRIMARY_DISABLED : PRIMARY_ENABLED}`}
                    >
                        {isBusy ? t("resetting") : t("reset")}
                    </motion.button>
                </form>
            )}

            {step !== "password" && statusMessage && (
                <p role="status" className={STATUS_BOX}>
                    {statusMessage}
                </p>
            )}

            <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                onClick={onBack}
                className={GHOST_BUTTON}
            >
                {t("back")}
            </motion.button>
        </motion.div>
    );
}