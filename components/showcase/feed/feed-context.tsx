"use client";

import { createContext, useContext } from "react";

type FeedState = {
    /** Shared across all videos, like Reels: unmuting once applies to the next posts */
    muted: boolean;
    setMuted: (muted: boolean) => void;
    reducedMotion: boolean;
};

const FeedContext = createContext<FeedState | null>(null);

export const FeedProvider = FeedContext.Provider;

export function useFeed(): FeedState {
    const value = useContext(FeedContext);
    if (!value) throw new Error("useFeed must be used inside <Feed>");
    return value;
}
