import type { LucideIcon } from "lucide-react";

type SquircleIconProps = {
    icon: LucideIcon;
    size?: "sm" | "md" | "lg";
    strokeWidth?: number;
    className?: string;
    label?: string;
};

const SIZE_MAP = {
    sm: { box: "h-9 w-9 rounded-[12px]", icon: 16 },
    md: { box: "h-11 w-11 rounded-[15px]", icon: 19 },
    lg: { box: "h-12 w-12 rounded-[16px]", icon: 22 },
} as const;

export function SquircleIcon({
    icon: Icon,
    size = "md",
    strokeWidth = 1.85,
    className = "",
    label,
}: SquircleIconProps) {
    const config = SIZE_MAP[size];

    return (
        <span
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
            className={`inline-flex shrink-0 items-center justify-center border border-neutral-800 bg-neutral-950 text-neutral-200 ${config.box} ${className}`}
        >
            <Icon size={config.icon} strokeWidth={strokeWidth} />
        </span>
    );
}