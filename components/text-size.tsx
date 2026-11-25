"use client";

import { useCallback, useSyncExternalStore } from "react";

export type TextSize = "small" | "default" | "large" | "xlarge";

export const TEXT_SIZE_OPTIONS: { value: TextSize; label: string }[] = [
    { value: "small", label: "Small" },
    { value: "default", label: "Default" },
    { value: "large", label: "Large" },
    { value: "xlarge", label: "Extra large" },
];

const TEXT_SIZE_STORAGE_KEY = "versatile-text-size";
const TEXT_SIZE_CHANGE_EVENT = "versatile-text-size-change";

// Used only when localStorage is unavailable
let memoryTextSize: TextSize | null = null;

function isTextSize(value: unknown): value is TextSize {
    return (
        value === "small" ||
        value === "default" ||
        value === "large" ||
        value === "xlarge"
    );
}

function getSnapshot(): TextSize {
    try {
        const stored = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
        if (isTextSize(stored)) return stored;
    } catch {
        // Ignore storage errors
    }
    return memoryTextSize ?? "default";
}

function getServerSnapshot(): TextSize {
    return "default";
}

// The CSS in globals.css reads this attribute (set early by the inline script in layout.tsx)
function applyToDocument(size: TextSize) {
    const root = document.documentElement;
    if (size === "default") {
        delete root.dataset.textSize;
    } else {
        root.dataset.textSize = size;
    }
}

function subscribe(onChange: () => void) {
    const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === TEXT_SIZE_STORAGE_KEY) {
            applyToDocument(getSnapshot()); // keep other tabs in sync
            onChange();
        }
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(TEXT_SIZE_CHANGE_EVENT, onChange);
    return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(TEXT_SIZE_CHANGE_EVENT, onChange);
    };
}

export function useTextSize() {
    const textSize = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    const setTextSize = useCallback((next: TextSize) => {
        try {
            if (next === "default") {
                window.localStorage.removeItem(TEXT_SIZE_STORAGE_KEY);
            } else {
                window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, next);
            }
            memoryTextSize = null;
        } catch {
            memoryTextSize = next;
        }
        applyToDocument(next);
        window.dispatchEvent(new Event(TEXT_SIZE_CHANGE_EVENT));
    }, []);

    return { textSize, setTextSize };
}