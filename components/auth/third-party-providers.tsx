"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";

const FAST_EASE = [0.22, 1, 0.36, 1] as const;

export type ThirdPartyProvider =
    | "apple"
    | "google"
    | "facebook"
    | "github"
    | "x"
    | "microsoft";

export const THIRD_PARTY_PROVIDER_LABELS: Record<ThirdPartyProvider, string> = {
    apple: "Apple",
    google: "Google",
    facebook: "Facebook",
    github: "GitHub",
    x: "X",
    microsoft: "Microsoft",
};

// Monochrome brand glyphs (24x24, filled with currentColor)
const PROVIDERS: { id: ThirdPartyProvider; paths: string[] }[] = [
    {
        id: "apple",
        paths: ["M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"],
    },
    {
        id: "google",
        paths: ["M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.05 6.62 2.05 12c0 5.38 4.4 10 10.05 10 5.98 0 9.9-4.18 9.9-10.05 0-.62-.15-.85-.65-.85z"],
    },
    {
        id: "facebook",
        paths: ["M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"],
    },
    {
        id: "github",
        paths: ["M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"],
    },
    {
        id: "x",
        paths: ["M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"],
    },
    {
        id: "microsoft",
        paths: [
            "M1 1h10v10H1z",
            "M13 1h10v10H13z",
            "M1 13h10v10H1z",
            "M13 13h10v10H13z",
        ],
    },
];

type ThirdPartyProvidersProps = {
    statusMessage: string | null;
    onSelectProvider: (provider: ThirdPartyProvider) => void;
    onBackToCredentials: () => void;
};

export function ThirdPartyProviders({
    statusMessage,
    onSelectProvider,
    onBackToCredentials,
}: ThirdPartyProvidersProps) {
    const t = useTranslations("Providers");
    return (
        <motion.div
            key="providers-view"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.12, ease: FAST_EASE }}
            className="space-y-4"
        >
            <div className="grid grid-cols-2 gap-3">
                {PROVIDERS.map(({ id, paths }) => (
                    <motion.button
                        key={id}
                        type="button"
                        aria-label={t("continueWith", {
                            provider: THIRD_PARTY_PROVIDER_LABELS[id],
                        })}
                        whileTap={{ scale: 0.985 }}
                        transition={{ duration: 0.12, ease: FAST_EASE }}
                        onClick={() => onSelectProvider(id)}
                        className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-[12px] bg-neutral-700 px-3 text-sm font-medium leading-none text-neutral-100 select-none transition-colors duration-100 hover:bg-neutral-600 hover:text-white active:bg-neutral-800 active:text-neutral-100 light:bg-neutral-300 light:text-neutral-900 light:hover:bg-neutral-400 light:hover:text-neutral-900 light:active:bg-neutral-500 light:active:text-neutral-950"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="1rem"
                            height="1rem"
                            fill="currentColor"
                            aria-hidden="true"
                            className="shrink-0"
                        >
                            {paths.map((d) => (
                                <path key={d} d={d} />
                            ))}
                        </svg>
                        <span>{THIRD_PARTY_PROVIDER_LABELS[id]}</span>
                    </motion.button>
                ))}
            </div>

            {statusMessage && (
                <p
                    role="status"
                    className="rounded-[12px] bg-neutral-800/60 px-4 py-3 text-xs text-neutral-300 grayscale light:bg-neutral-100 light:text-neutral-700"
                >
                    {statusMessage}
                </p>
            )}

            <motion.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={{ duration: 0.12, ease: FAST_EASE }}
                onClick={onBackToCredentials}
                className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-transparent px-6 text-sm font-semibold leading-none text-neutral-300 select-none transition-colors duration-100 hover:bg-neutral-800/60 active:bg-neutral-700/60 hover:text-neutral-200 active:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-100 light:active:bg-neutral-200/70 light:active:text-neutral-900 light:hover:text-neutral-950"
            >
                {t("continueWithPhoneOrEmail")}
            </motion.button>
        </motion.div>
    );
}