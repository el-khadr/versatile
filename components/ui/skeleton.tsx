import type { HTMLAttributes } from "react";

type SkeletonRadius = "sm" | "md" | "lg" | "full";

type SkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    /** Matches the radii used across the UI (6 / 8 / 12px / pill) */
    radius?: SkeletonRadius;
    /** Sits inside a line of text so the real line-height is preserved */
    inline?: boolean;
};

const RADIUS: Record<SkeletonRadius, string> = {
    sm: "rounded-[6px]",
    md: "rounded-[8px]",
    lg: "rounded-[12px]",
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
