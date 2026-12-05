import type { LucideIcon } from "lucide-react";

export const FLAT_SURFACE = "bg-neutral-800 text-neutral-100 light:bg-neutral-200 light:text-neutral-900";

export function PlaceholderArt({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
    return (
        <div
            role="img"
            aria-label={label}
            className={`absolute inset-0 flex items-center justify-center ${FLAT_SURFACE}`}
        >
            <Icon size={44} strokeWidth={1.4} aria-hidden="true" className="text-neutral-500" />
        </div>
    );
}
