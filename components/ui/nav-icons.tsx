import type { ReactNode } from "react";
import { Accessibility, Compass, Globe, Palette, Search, ShieldCheck, SquarePlus, UserRound } from "lucide-react";

export type NavIconProps = {
    size?: number;
    /** Selected state: the icon becomes two-tone (a soft body in the secondary tone, outline and details in the primary tone) */
    filled?: boolean;
    strokeWidth?: number;
    className?: string;
};

/** Opacity of the secondary tone (the body of a selected icon). The primary tone is the text color at full strength. */
const SECONDARY_TONE = 0.14;

type TwoToneProps = {
    size: number;
    strokeWidth: number;
    className?: string;
    /** Closed shapes: secondary-tone fill with a primary-tone outline */
    body?: ReactNode;
    /** Secondary-tone fill with no outline (a part of the body whose edge is already drawn by a stroke) */
    softFill?: ReactNode;
    /** Open strokes in the primary tone */
    strokes?: ReactNode;
    /** Small solid shapes in the primary tone */
    solids?: ReactNode;
};

/** Two-tone icon: every selected icon uses the same recipe, so the set stays consistent. */
function TwoTone({ size, strokeWidth, className, body, softFill, strokes, solids }: TwoToneProps) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            aria-hidden="true"
            className={className}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {softFill && (
                <g fill="currentColor" fillOpacity={SECONDARY_TONE} stroke="none">
                    {softFill}
                </g>
            )}
            {body && (
                <g fill="currentColor" fillOpacity={SECONDARY_TONE} stroke="currentColor" strokeWidth={strokeWidth}>
                    {body}
                </g>
            )}
            {strokes && (
                <g fill="none" stroke="currentColor" strokeWidth={strokeWidth}>
                    {strokes}
                </g>
            )}
            {solids && (
                <g fill="currentColor" stroke="currentColor" strokeWidth={strokeWidth / 2}>
                    {solids}
                </g>
            )}
        </svg>
    );
}

export function CompassIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Compass size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={<circle cx="12" cy="12" r="10" />}
            solids={<polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />}
        />
    );
}

export function SquarePlusIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <SquarePlus size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={<rect x="3" y="3" width="18" height="18" rx="4" />}
            strokes={<path d="M12 8v8M8 12h8" />}
        />
    );
}

export function SearchIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Search size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={<circle cx="11" cy="11" r="8" />}
            strokes={<path d="m21 21-4.3-4.3" />}
        />
    );
}

export function UserIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <UserRound size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={<circle cx="12" cy="8" r="5" />}
            softFill={<path d="M4 21a8 8 0 0 1 16 0z" />}
            strokes={<path d="M20 21a8 8 0 0 0-16 0" />}
        />
    );
}

export function PaletteIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Palette size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={
                <path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" />
            }
            solids={
                <>
                    <circle cx="13.5" cy="6.5" r="1" />
                    <circle cx="17.5" cy="10.5" r="1" />
                    <circle cx="6.5" cy="12.5" r="1" />
                    <circle cx="8.5" cy="7.5" r="1" />
                </>
            }
        />
    );
}

export function AccessibilityIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Accessibility size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={<circle cx="12" cy="12" r="10" />}
            strokes={<path d="M7.2 10.6h9.6M12 10.6v3.2M12 13.8l-2.2 4.4M12 13.8l2.2 4.4" />}
            solids={<circle cx="12" cy="7.4" r="1.2" />}
        />
    );
}

export function ShieldCheckIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <ShieldCheck size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            }
            strokes={<path d="m9 12 2 2 4-4" />}
        />
    );
}

export function GlobeIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Globe size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <TwoTone
            size={size}
            strokeWidth={strokeWidth}
            className={className}
            body={<circle cx="12" cy="12" r="10" />}
            strokes={
                <>
                    <path d="M2 12h20" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </>
            }
        />
    );
}
