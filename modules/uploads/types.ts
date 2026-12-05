/** Plain constants (no imports) so the database schema and the domain code share one list. */
export const UPLOAD_STATUSES = ["pending", "ready", "attached"] as const;
export const PROOF_KINDS = ["image"] as const;
