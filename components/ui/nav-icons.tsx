import { useId, type ReactNode } from "react";
import { Accessibility, Compass, Palette, Search, ShieldCheck, SquarePlus, UserRound } from "lucide-react";

export type NavIconProps = {
    size?: number;
    /** Selected state: the icon becomes a solid shape (outline icons stay as they are otherwise) */
    filled?: boolean;
    strokeWidth?: number;
    className?: string;
};

type ShellProps = { size: number; className?: string; children: ReactNode };

function Shell({ size, className, children }: ShellProps) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            aria-hidden="true"
            className={className}
        >
            {children}
        </svg>
    );
}

/** A solid shape with some details cut out (mask), so the cut-outs show whatever is behind the icon. */
function Solid({ size, className, shape, cutouts }: { size: number; className?: string; shape: ReactNode; cutouts: ReactNode }) {
    const id = useId();
    return (
        <Shell size={size} className={className}>
            <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
                <g fill="white">{shape}</g>
                <g fill="black" stroke="black" strokeLinecap="round" strokeLinejoin="round">
                    {cutouts}
                </g>
            </mask>
            <rect width="24" height="24" fill="currentColor" mask={`url(#${id})`} />
        </Shell>
    );
}

export function CompassIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Compass size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <Solid
            size={size}
            className={className}
            shape={<circle cx="12" cy="12" r="10" />}
            cutouts={<polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" stroke="none" />}
        />
    );
}

export function SquarePlusIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <SquarePlus size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <Solid
            size={size}
            className={className}
            shape={<rect x="3" y="3" width="18" height="18" rx="4" />}
            cutouts={<path d="M12 8v8M8 12h8" fill="none" strokeWidth="2" />}
        />
    );
}

export function SearchIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    // Search has no closed shape to fill, so its selected state is a heavier stroke
    return <Search size={size} strokeWidth={filled ? strokeWidth + 0.9 : strokeWidth} className={className} aria-hidden="true" />;
}

export function UserIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <UserRound size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <Shell size={size} className={className}>
            <circle cx="12" cy="8" r="5" fill="currentColor" />
            <path d="M4 21a8 8 0 0 1 16 0z" fill="currentColor" />
        </Shell>
    );
}

export function PaletteIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Palette size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    const dot = (cx: number, cy: number) => `M${cx - 1.3} ${cy}a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z`;
    return (
        <Shell size={size} className={className}>
            <path
                fill="currentColor"
                fillRule="evenodd"
                d={`M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z ${dot(13.5, 6.5)} ${dot(17.5, 10.5)} ${dot(6.5, 12.5)} ${dot(8.5, 7.5)}`}
            />
        </Shell>
    );
}

export function AccessibilityIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <Accessibility size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <Solid
            size={size}
            className={className}
            shape={<circle cx="12" cy="12" r="10" />}
            cutouts={
                <>
                    <circle cx="12" cy="7.4" r="1.6" stroke="none" />
                    <path d="M7.2 10.6h9.6M12 10.6v3.2M12 13.8l-2.2 4.4M12 13.8l2.2 4.4" fill="none" strokeWidth="1.9" />
                </>
            }
        />
    );
}

export function ShieldCheckIcon({ size = 24, filled = false, strokeWidth = 2, className }: NavIconProps) {
    if (!filled) return <ShieldCheck size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
    return (
        <Solid
            size={size}
            className={className}
            shape={
                <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            }
            cutouts={<path d="m9 12 2 2 4-4" fill="none" strokeWidth="2" />}
        />
    );
}
