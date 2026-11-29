export const LOCALES = ["en", "ar"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "NEXT_LOCALE";

export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const LOCALE_META: Record<Locale, { label: string; dir: "ltr" | "rtl" }> = {
    en: { label: "English", dir: "ltr" },
    ar: { label: "العربية", dir: "rtl" },
};

export function isLocale(value: unknown): value is Locale {
    return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
    if (!acceptLanguage) return DEFAULT_LOCALE;

    const ranked = acceptLanguage
        .split(",")
        .map((part, index) => {
            const [tag, ...params] = part.trim().split(";");
            const qParam = params.find((p) => p.trim().startsWith("q="));
            const q = qParam ? Number.parseFloat(qParam.trim().slice(2)) : 1;
            return {
                primary: tag.trim().toLowerCase().split("-")[0],
                q: Number.isFinite(q) ? q : 0,
                index,
            };
        })
        .filter((entry) => entry.primary && entry.q > 0)
        .sort((a, b) => b.q - a.q || a.index - b.index);

    for (const { primary } of ranked) {
        if (isLocale(primary)) return primary;
    }
    return DEFAULT_LOCALE;
}
