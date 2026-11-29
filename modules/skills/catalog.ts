import { z } from "zod";

/**
 * Platform-defined talent / content types. Display names are translated (messages "Skills.<slug>"),
 * and each slug has an icon (components/skills/skill-badge.tsx). Free-text skill names are not used.
 */
export const SKILL_SLUGS = [
    "software",
    "design",
    "motion",
    "photography",
    "video",
    "audio",
    "music",
    "writing",
    "crafts",
    "engineering",
] as const;

export const skillSlugSchema = z.enum(SKILL_SLUGS);
export type SkillSlug = z.infer<typeof skillSlugSchema>;
