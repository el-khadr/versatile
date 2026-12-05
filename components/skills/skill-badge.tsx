"use client";

import {
    AudioLines,
    Camera,
    Clapperboard,
    Code,
    Cpu,
    Hammer,
    Music,
    PenLine,
    PenTool,
    Video,
    type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { SkillSlug } from "@/modules/skills/catalog";

export const SKILL_ICONS: Record<SkillSlug, LucideIcon> = {
    software: Code,
    design: PenTool,
    motion: Clapperboard,
    photography: Camera,
    video: Video,
    audio: AudioLines,
    music: Music,
    writing: PenLine,
    crafts: Hammer,
    engineering: Cpu,
};

/**
 * Small round mark for the talent type, placed on the corner of the owner's avatar
 * (like a verification mark, but it says what kind of work this is). The translated name is the tooltip
 * and the accessible name.
 */
export function SkillBadge({ slug, className = "" }: { slug: SkillSlug; className?: string }) {
    const t = useTranslations("Skills");
    const Icon = SKILL_ICONS[slug];
    const name = t(slug);

    return (
        <span
            title={name}
            className={`pointer-events-auto inline-flex size-[1.125rem] items-center justify-center rounded-full bg-white text-neutral-900 ${className}`}
        >
            <Icon size={11} strokeWidth={2.4} aria-hidden="true" />
            <span className="sr-only">{name}</span>
        </span>
    );
}
