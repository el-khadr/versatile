import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { ONBOARDING_STAGES, ORGANIZATION_ROLES, SECONDARY_SKILLS_MAX } from "../../modules/onboarding/types";
import { SKILL_SLUGS } from "../../modules/skills/catalog";
import { user } from "./auth";
import { arrayWithin, oneOf } from "./checks";

export const ACCOUNT_TYPES = ["viewer", "talent", "business"] as const;

/** Public identity of a user (what the platform shows), separate from Better Auth's private tables. */
export const profile = pgTable(
    "profile",
    {
        userId: text("user_id")
            .primaryKey()
            .references(() => user.id, { onDelete: "cascade" }),
        /** Unique, lowercase, a-z 0-9 underscore, 3-30 chars (see handleSchema). Generated until onboarding. */
        handle: text("handle").notNull().unique(),
        displayName: text("display_name").notNull(),
        avatarKey: text("avatar_key"),
        /** What the person is on the platform: viewer (default), talent or business. Chosen in onboarding (M3). */
        accountType: text("account_type").notNull().default("viewer"),
        /** Talent only: the platform skill the person works in (a slug of the skill catalog). */
        skill: text("skill"),
        /** Talent only: up to three more skills besides the primary one. */
        secondarySkills: text("secondary_skills").array().notNull().default(sql`'{}'::text[]`),
        /** Business only: the company, team or trade name. */
        organization: text("organization"),
        /** Business only: whether the person owns the organization or acts for it as a partner/delegate. */
        organizationRole: text("organization_role"),
        /** Where the person is in onboarding; "done" also covers skipped. */
        onboardingStage: text("onboarding_stage").notNull().default("type"),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        check("profile_account_type_check", oneOf(table.accountType, ACCOUNT_TYPES)),
        check("profile_skill_check", sql`${table.skill} is null or ${oneOf(table.skill, SKILL_SLUGS)}`),
        check("profile_secondary_skills_check", sql`${arrayWithin(table.secondarySkills, SKILL_SLUGS)} and cardinality(${table.secondarySkills}) <= ${sql.raw(String(SECONDARY_SKILLS_MAX))}`),
        check("profile_organization_role_check", sql`${table.organizationRole} is null or ${oneOf(table.organizationRole, ORGANIZATION_ROLES)}`),
        check("profile_onboarding_stage_check", oneOf(table.onboardingStage, ONBOARDING_STAGES)),
    ],
);
