const MEDIA_BASE_URL = process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "";

/**
 * Resolves an object-storage key to a URL, or null when it cannot be resolved yet.
 * Mock keys ("mock/...") are served from /public; real keys use NEXT_PUBLIC_MEDIA_BASE_URL (R2, M4).
 */
export function mediaUrl(key: string): string | null {
    if (key.startsWith("mock/")) return `/${key}`;
    if (MEDIA_BASE_URL) return `${MEDIA_BASE_URL.replace(/\/$/, "")}/${key}`;
    return null;
}

/** "m:ss" for audio/video durations. */
export function formatDuration(totalSeconds: number): string {
    const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function hostnameOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return url;
    }
}
