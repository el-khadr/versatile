/** Plain constants (no imports) so the database schema and the domain schemas share one list. */
export const ONBOARDING_STAGES = ["type", "identity", "focus", "done"] as const;

/** A business account's relation to the organization: its owner, or a partner/delegate acting for it. */
export const ORGANIZATION_ROLES = ["owner", "representative"] as const;

/** A talent has one primary skill and up to this many secondary ones. */
export const SECONDARY_SKILLS_MAX = 3;
