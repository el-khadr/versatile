import { z } from "zod";
import { skillSlugSchema } from "@/modules/skills/catalog";

/**
 * DRAFT contracts for the Showcase Card (milestone M0).
 * Adjust the proof kinds and limits once the proof format is decided;
 * everything else (repository, mock, UI) derives its types from here.
 */

export const ROLES = ["talent", "business", "viewer"] as const;
export const roleSchema = z.enum(ROLES);
export type Role = z.infer<typeof roleSchema>;

export const handleSchema = z
    .string()
    .regex(/^[a-z0-9_]{3,30}$/, "3–30 chars: a–z, 0–9, underscore");

const proofBase = {
    id: z.string().min(1),
    createdAt: z.iso.datetime(),
};

export const proofSchema = z.discriminatedUnion("kind", [
    z.object({
        ...proofBase,
        kind: z.literal("link"),
        url: z.url({ protocol: /^https?$/ }), // http(s) only: a plain z.url() also accepts javascript: URLs
        title: z.string().min(1).max(120),
    }),
    z.object({
        ...proofBase,
        kind: z.literal("image"),
        assetKey: z.string().min(1), // object-storage key (R2), never a raw URL
        alt: z.string().max(200),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
    }),
    z.object({
        ...proofBase,
        kind: z.literal("video"),
        assetKey: z.string().min(1),
        posterKey: z.string().min(1).nullable(),
        durationSec: z.number().positive(),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        caption: z.string().max(200).optional(),
    }),
    z.object({
        ...proofBase,
        kind: z.literal("audio"),
        assetKey: z.string().min(1),
        title: z.string().min(1).max(120),
        durationSec: z.number().positive(),
        peaks: z.array(z.number().min(0).max(1)).max(128).optional(), // precomputed waveform bars
    }),
    z.object({
        ...proofBase,
        kind: z.literal("update"), // a dated progress note
        body: z.string().min(1).max(1000),
    }),
]);
export type Proof = z.infer<typeof proofSchema>;

export const showcaseCardSchema = z.object({
    id: z.string().min(1),
    owner: z.object({
        handle: handleSchema,
        displayName: z.string().min(1).max(80),
        avatarKey: z.string().nullable(),
    }),
    skill: z.object({
        slug: skillSlugSchema, // platform catalog; the name is translated in the UI
    }),
    headline: z.string().min(1).max(140),
    proofs: z.array(proofSchema).min(1).max(6),
    openToCoffee: z.boolean(), // accepts a quick work chat invitation
    updatedAt: z.iso.datetime(),
});
export type ShowcaseCard = z.infer<typeof showcaseCardSchema>;

export const listCardsParamsSchema = z.object({
    cursor: z.string().optional(),
    limit: z.number().int().min(1).max(50).default(12),
    skill: skillSlugSchema.optional(),
});
export type ListCardsParams = z.input<typeof listCardsParamsSchema>;
