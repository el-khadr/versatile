import { z } from "zod";
import { badgeTypeSchema } from "@/modules/badges/schema";
import { organizationRoleSchema, stageSchema } from "@/modules/onboarding/schema";
import { skillSlugSchema } from "@/modules/skills/catalog";
import { handleSchema, roleSchema } from "@/modules/showcase/schema";

/** The signed-in user as the UI needs it (navigation, account menu, settings). */
export const currentUserSchema = z.object({
    id: z.string().min(1),
    displayName: z.string().min(1).max(80),
    handle: handleSchema,
    avatarKey: z.string().nullable(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
    emailVerified: z.boolean(),
    accountType: roleSchema,
    badge: badgeTypeSchema.nullable(),
    skill: skillSlugSchema.nullable(),
    secondarySkills: z.array(skillSlugSchema),
    organization: z.string().nullable(),
    organizationRole: organizationRoleSchema.nullable(),
    onboardingStage: stageSchema,
});
export type CurrentUser = z.infer<typeof currentUserSchema>;
