import { z } from "zod";
import { ONBOARDING_STAGES, ORGANIZATION_ROLES } from "./types";

export const stageSchema = z.enum(ONBOARDING_STAGES);
export type OnboardingStage = z.infer<typeof stageSchema>;

export const organizationRoleSchema = z.enum(ORGANIZATION_ROLES);
export type OrganizationRole = z.infer<typeof organizationRoleSchema>;
