import type { HTMLAttributes } from "react";

type SkeletonRadius = "none" | "sm" | "md" | "lg" | "xl" | "full";

type SkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    /** Matches the radii used across the UI (6 / 8 / 12 / 24px / pill) */
    radius?: SkeletonRadius;
    /** Sits inside a line of text so the real line-height is preserved */
    inline?: boolean;
};

const RADIUS: Record<SkeletonRadius, string> = {
    none: "rounded-none",
    sm: "rounded-[6px]",
    md: "rounded-[8px]",
    lg: "rounded-[12px]",
    xl: "rounded-[24px]",
    full: "rounded-full",
};

/**
 * Base loading placeholder. Colors and the shimmer live in globals.css
 * (`.skeleton`), so it follows the dark/light theme and RTL automatically.
 * Size it with utilities, e.g. `<Skeleton className="h-3 w-16" />`.
 */
export function Skeleton({
    radius = "sm",
    inline = false,
    className = "",
    ...props
}: SkeletonProps) {
    return (
        <span
            aria-hidden="true"
            className={`skeleton ${inline ? "inline-block align-middle" : "block"} ${RADIUS[radius]} ${className}`}
            {...props}
        />
    );
}
