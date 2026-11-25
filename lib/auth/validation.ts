import { COUNTRY_OPTIONS, type CountryOption } from "@/constants/countries";

// Longest dial code first (so "1876" beats "1"); for countries sharing the
// same dial code, the one flagged `primary` wins (US for "1", RU for "7", ...).
const SORTED_BY_DIAL = [...COUNTRY_OPTIONS].sort(
    (a, b) =>
        b.dialCode.length - a.dialCode.length ||
        Number(Boolean(b.primary)) - Number(Boolean(a.primary))
);

export const FALLBACK_COUNTRY: CountryOption =
    COUNTRY_OPTIONS.find((c) => c.code === "US") ?? COUNTRY_OPTIONS[0];

export function matchCountryByDialDigits(
    dialDigits: string
): CountryOption | null {
    if (!dialDigits) return null;
    for (const country of SORTED_BY_DIAL) {
        if (dialDigits.startsWith(country.dialCode)) {
            return country;
        }
    }
    return null;
}

export function formatSpacedDigits(digits: string, groups: number[]): string {
    if (!digits) return "";
    const parts: string[] = [];
    let cursor = 0;

    for (const groupLen of groups) {
        if (cursor >= digits.length) break;
        parts.push(digits.slice(cursor, cursor + groupLen));
        cursor += groupLen;
    }

    if (cursor < digits.length) {
        parts.push(digits.slice(cursor));
    }

    return parts.join(" ");
}

export function normalizeUsername(raw: string): string {
    return raw
        .toLowerCase()
        .replace(/^@+/, "")
        .replace(/[^a-z0-9_-]/g, "");
}

export function isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export async function detectCountryFromIp(
    signal?: AbortSignal
): Promise<CountryOption> {
    try {
        const res = await fetch("https://ipwho.is/", {
            signal,
            cache: "no-store",
        });
        if (!res.ok) return FALLBACK_COUNTRY;

        const data = (await res.json()) as {
            success?: boolean;
            country_code?: string;
        };
        const isoCode = data.success ? data.country_code?.toUpperCase() : null;

        if (isoCode) {
            const matched = COUNTRY_OPTIONS.find((c) => c.code === isoCode);
            if (matched) return matched;
        }
    } catch {
        // Ignore network/abort errors and keep US fallback
    }

    return FALLBACK_COUNTRY;
}