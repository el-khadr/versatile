import type { Role } from "@/modules/showcase/schema";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageType = (typeof IMAGE_TYPES)[number];

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MIN_IMAGE_SIDE = 300;
export const MAX_IMAGE_PIXELS = 40_000_000;
export const MAIN_IMAGE_MAX_SIDE = 1600;
export const THUMB_IMAGE_MAX_SIDE = 480;

export const UPLOADS_PER_HOUR = 40;
export const MAX_UNATTACHED_UPLOADS = 12;
export const ORPHAN_TTL_MS = 24 * 60 * 60 * 1000;
export const PRESIGN_TTL_SEC = 600;

export type Publisher = { id: string; accountType: Role; emailVerified: boolean; onboardingStage: string };

/** Only a verified talent account that finished onboarding can upload and publish. */
export function publishDenial(actor: Publisher): "unverified" | "role" | "onboarding" | null {
    if (!actor.emailVerified) return "unverified";
    if (actor.accountType !== "talent") return "role";
    if (actor.onboardingStage !== "done") return "onboarding";
    return null;
}

export function isImageType(value: unknown): value is ImageType {
    return typeof value === "string" && (IMAGE_TYPES as readonly string[]).includes(value);
}
