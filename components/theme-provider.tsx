"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useSyncExternalStore,
    type ReactNode,
} from "react";

export type ThemePreference = "dark" | "light" | "device";
export type ResolvedTheme = "dark" | "light";

const THEME_STORAGE_KEY = "versatile-theme";
const THEME_CHANGE_EVENT = "versatile-theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

type ThemeContextValue = {
    theme: ThemePreference;
    resolvedTheme: ResolvedTheme;
    setTheme: (nextTheme: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isPreference(value: unknown): value is ThemePreference {
    return value === "dark" || value === "light" || value === "device";
}

/* ---------- Preference store (localStorage + in-memory fallback) ---------- */

// Used only when localStorage is unavailable (private mode, blocked storage...)
let memoryPreference: ThemePreference | null = null;

function getPreferenceSnapshot(): ThemePreference | null {
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (isPreference(stored)) return stored;
    } catch {
        // Ignore storage errors
    }
    return memoryPreference;
}

function getPreferenceServerSnapshot(): ThemePreference | null {
    return null;
}

function subscribePreference(onChange: () => void) {
    const handleStorage = (event: StorageEvent) => {
        // key === null means storage was cleared
        if (event.key === null || event.key === THEME_STORAGE_KEY) onChange();
    };
    window.addEventListener("storage", handleStorage); // sync across tabs
    window.addEventListener(THEME_CHANGE_EVENT, onChange); // same tab
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    };
}

/* ---------- System theme store ---------- */

function getSystemSnapshot(): ResolvedTheme {
    return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function getSystemServerSnapshot(): ResolvedTheme {
    return "dark";
}

function subscribeSystem(onChange: () => void) {
    const mediaQuery = window.matchMedia(DARK_QUERY);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
}

/* ---------- Hydration flag ---------- */

function subscribeNoop() {
    return () => { };
}

/* ---------- DOM sync ---------- */

function syncDocumentTheme(preference: ThemePreference, resolved: ResolvedTheme) {
    const root = document.documentElement;
    const themeChanged = !root.classList.contains(resolved);

    // Switch instantly: temporarily disable every CSS transition (see globals.css)
    if (themeChanged) root.setAttribute("data-theme-switching", "");

    if (themeChanged) {
        root.classList.remove("dark", "light");
        root.classList.add(resolved);
    }
    if (root.dataset.theme !== resolved) root.dataset.theme = resolved;
    if (root.dataset.themePreference !== preference) {
        root.dataset.themePreference = preference;
    }
    if (root.style.colorScheme !== resolved) root.style.colorScheme = resolved;

    // Keep the mobile browser UI color (address bar) in sync with the theme
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.appendChild(meta);
    }
    const color = resolved === "dark" ? "#171717" : "#ffffff";
    if (meta.content !== color) meta.content = color;

    if (themeChanged) {
        // Force a style recalculation while transitions are disabled, then restore them
        void window.getComputedStyle(root).opacity;
        window.setTimeout(() => root.removeAttribute("data-theme-switching"), 1);
    }
}

export function ThemeProvider({
    children,
    defaultTheme = "device",
}: {
    children: ReactNode;
    defaultTheme?: ThemePreference;
}) {
    // Server snapshot matches SSR output, so no hydration mismatch.
    const storedPreference = useSyncExternalStore(
        subscribePreference,
        getPreferenceSnapshot,
        getPreferenceServerSnapshot
    );
    const systemTheme = useSyncExternalStore(
        subscribeSystem,
        getSystemSnapshot,
        getSystemServerSnapshot
    );
    const isHydrated = useSyncExternalStore(
        subscribeNoop,
        () => true,
        () => false
    );

    const theme: ThemePreference = storedPreference ?? defaultTheme;
    const resolvedTheme: ResolvedTheme =
        theme === "device" ? systemTheme : theme;

    useEffect(() => {
        // The inline script in <head> already applied the correct theme before
        // paint. Wait until real client values are in place so the server
        // fallback never overwrites it (this was causing a flash).
        if (!isHydrated) return;
        syncDocumentTheme(theme, resolvedTheme);
    }, [isHydrated, theme, resolvedTheme]);

    const setTheme = useCallback((nextTheme: ThemePreference) => {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
            memoryPreference = null;
        } catch {
            memoryPreference = nextTheme;
        }
        window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    }, []);

    const value = useMemo(
        () => ({ theme, resolvedTheme, setTheme }),
        [theme, resolvedTheme, setTheme]
    );

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
}