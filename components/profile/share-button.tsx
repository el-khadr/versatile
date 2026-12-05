"use client";

import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";

/** Shares the profile with the system share sheet when there is one, otherwise copies the link. */
export function ShareButton({ name }: { name: string }) {
    const t = useTranslations("Profile");
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 2500);
        return () => clearTimeout(timer);
    }, [copied]);

    async function share() {
        const url = window.location.href;
        if (navigator.share) {
            try {
                await navigator.share({ title: name, url });
                return;
            } catch (error) {
                if ((error as Error).name === "AbortError") return;
            }
        }
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
        } catch {
            window.prompt(t("share"), url);
        }
    }

    return (
        <button
            type="button"
            onClick={share}
            aria-label={copied ? t("shareCopied") : t("share")}
            title={copied ? t("shareCopied") : t("share")}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-[12px] text-neutral-300 transition-colors duration-100 hover:bg-neutral-800/60 hover:text-neutral-100 light:text-neutral-700 light:hover:bg-neutral-100 light:hover:text-neutral-900"
        >
            {copied ? <Check size={20} strokeWidth={1.85} aria-hidden="true" /> : <Share2 size={20} strokeWidth={1.85} aria-hidden="true" />}
            <span role="status" className="sr-only">
                {copied ? t("shareCopied") : ""}
            </span>
        </button>
    );
}
