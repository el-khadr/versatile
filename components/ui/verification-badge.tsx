import { BadgeCheck, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { BadgeType } from "@/modules/badges/schema";
import { VISIBLE_BADGE_TYPES } from "@/modules/badges/types";

type VisibleType = (typeof VISIBLE_BADGE_TYPES)[number];

function isVisible(type: BadgeType): type is VisibleType {
    return (VISIBLE_BADGE_TYPES as readonly string[]).includes(type);
}

/**
 * Each badge type has its own shape and a text name, so meaning never depends on color alone.
 * Only types in VISIBLE_BADGE_TYPES render; the rest are stored but hidden until they ship.
 */
const SHAPES: Record<VisibleType, LucideIcon> = {
    identity: BadgeCheck,
};

const DEFAULT_TONE = "text-neutral-400 light:text-neutral-500";

type VerificationBadgeProps = {
    type: BadgeType;
    size?: number;
    className?: string;
};

export function VerificationBadge({ type, size = 16, className = DEFAULT_TONE }: VerificationBadgeProps) {
    const t = useTranslations("Badges");
    if (!isVisible(type)) return null;
    const Shape = SHAPES[type];

    return (
        <span role="img" aria-label={t(`${type}.name`)} title={t(`${type}.hint`)} className={`inline-flex shrink-0 ${className}`}>
            <Shape size={size} strokeWidth={2} aria-hidden="true" />
        </span>
    );
}
