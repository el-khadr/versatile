/** Plain constants (no imports) so the database schema and the domain schemas share one list. */
export const BADGE_TYPES = ["identity", "paid", "hired", "contributor"] as const;
export const BADGE_STATUSES = ["active", "past", "revoked"] as const;

/** Highest first: the badge shown next to a name is the highest visible one the person holds. */
export const BADGE_PRECEDENCE = ["contributor", "hired", "paid", "identity"] as const;

/** Types that have a presentation in the UI today. Others are stored but not shown until they ship. */
export const VISIBLE_BADGE_TYPES = ["identity"] as const;
