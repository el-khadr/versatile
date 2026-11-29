import type { LucideIcon } from "lucide-react";

/** Deterministic gradient so each post/proof keeps its own look while real media is missing. */
export function gradientFor(seed: string) {
    let hue = 0;
    for (const char of seed) hue = (hue * 31 + char.charCodeAt(0)) % 360;
    return {
        backgroundImage: `radial-gradient(120% 80% at 20% 10%, hsl(${hue} 55% 32%) 0%, transparent 60%), linear-gradient(165deg, hsl(${(hue + 50) % 360} 45% 18%), hsl(${(hue + 110) % 360} 50% 8%))`,
    };
}

export function PlaceholderArt({
    seed,
    icon: Icon,
    label,
}: {
    seed: string;
    icon: LucideIcon;
    label: string;
}) {
    return (
        <div
            role="img"
            aria-label={label}
            style={gradientFor(seed)}
            className="absolute inset-0 flex items-center justify-center text-white/50"
        >
            <Icon size={44} strokeWidth={1.4} aria-hidden="true" />
        </div>
    );
}
