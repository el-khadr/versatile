"use client";

import { MotionConfig } from "motion/react";

/** Same motion setup as the auth screens: animations follow the device's reduced-motion setting. */
export function AppProviders({ children }: { children: React.ReactNode }) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
