import { z } from "zod";
import { BADGE_STATUSES, BADGE_TYPES } from "./types";

export const badgeTypeSchema = z.enum(BADGE_TYPES);
export type BadgeType = z.infer<typeof badgeTypeSchema>;

export const badgeStatusSchema = z.enum(BADGE_STATUSES);
export type BadgeStatus = z.infer<typeof badgeStatusSchema>;
