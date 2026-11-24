"use client";

import { motion } from "motion/react";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

type ThirdPartyProvidersProps = {
    statusMessage: string | null;
    onSelectProvider: (provider: "apple" | "google") => void;
    onBackToCredentials: () => void;
};

export function ThirdPartyProviders({
    statusMessage,
    onSelectProvider,
    onBackToCredentials,
}: ThirdPartyProvidersProps) {
    return (
        <motion.div
            key="providers-view"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.12, ease: FAST_EASE }}
            className="space-y-4"
        >
            <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                onClick={() => onSelectProvider("apple")}
                className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-[12px] bg-neutral-800 px-4 text-sm font-medium leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-700 hover:text-white active:bg-neutral-800 active:text-neutral-100"
            >
                <svg
                    viewBox="0 0 24 24"
                    width={16}
                    height={16}
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                </svg>
                <span>Continue with Apple</span>
            </motion.button>

            <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                onClick={() => onSelectProvider("google")}
                className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-[12px] bg-neutral-800 px-4 text-sm font-medium leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-700 hover:text-white active:bg-neutral-800 active:text-neutral-100"
            >
                <svg
                    viewBox="0 0 24 24"
                    width={16}
                    height={16}
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.05 6.62 2.05 12c0 5.38 4.4 10 10.05 10 5.98 0 9.9-4.18 9.9-10.05 0-.62-.15-.85-.65-.85z" />

                </svg>
                <span>Continue with Google</span>
            </motion.button>

            {statusMessage && (
                <p
                    role="status"
                    className="rounded-[12px] bg-neutral-900/50 px-4 py-3 text-xs text-neutral-300 grayscale"
                >
                    {statusMessage}
                </p>
            )}

            <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                onClick={onBackToCredentials}
                className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-900/60 active:bg-neutral-800/60 hover:text-neutral-200 active:text-neutral-100"
            >
                Continue with phone or email
            </motion.button>
        </motion.div>
    );
}