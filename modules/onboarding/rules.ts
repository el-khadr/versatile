import { SKILL_SLUGS } from "@/modules/skills/catalog";
import { ORGANIZATION_ROLES, SECONDARY_SKILLS_MAX } from "./types";

/** Input rules shared by the form (instant feedback) and the server (the real check). */

export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 50;
export const HANDLE_MIN = 3;
export const HANDLE_MAX = 30;
export const ORGANIZATION_MIN = 2;
export const ORGANIZATION_MAX = 80;

/** Names that routes or the platform will use; a handle becomes a URL (/[handle]) in the public profile. */
export const RESERVED_HANDLES: ReadonlySet<string> = new Set([
    "about", "account", "admin", "api", "app", "auth", "billing", "blog", "contact", "dashboard", "discover", "explore",
    "faq", "feed", "help", "home", "inbox", "join", "login", "logout", "me", "messages", "notifications", "onboarding",
    "password", "privacy", "profile", "register", "root", "search", "security", "settings", "signin", "signout", "signup",
    "status", "support", "system", "terms", "versatile", "www",
]);

const HANDLE_PATTERN = /^[a-z][a-z0-9_]*$/;
const CONTROL_CHARACTERS = /\p{C}/u;

/** Placeholder handles created with the account: "u" + 8 characters of [a-z0-9]. */
export function isGeneratedHandle(handle: string) {
    return /^u[a-z0-9]{8}$/.test(handle);
}

export type RuleResult<T> = { ok: true; value: T } | { ok: false; error: string };

function collapse(raw: unknown): string | null {
    return typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : null;
}

function validateText(raw: unknown, min: number, max: number, error: string): RuleResult<string> {
    const value = collapse(raw);
    if (value === null || CONTROL_CHARACTERS.test(value) || value.length < min || value.length > max) {
        return { ok: false, error };
    }
    return { ok: true, value };
}

export function validateDisplayName(raw: unknown) {
    return validateText(raw, DISPLAY_NAME_MIN, DISPLAY_NAME_MAX, "name_invalid");
}

export function validateOrganization(raw: unknown) {
    return validateText(raw, ORGANIZATION_MIN, ORGANIZATION_MAX, "organization_invalid");
}

/** Lowercase letters, digits and underscore; starts with a letter; 3-30 characters; not reserved. */
export function validateHandle(raw: unknown): RuleResult<string> {
    if (typeof raw !== "string") return { ok: false, error: "handle_invalid" };
    const value = raw.trim().replace(/^@/, "").toLowerCase();
    if (value.length < HANDLE_MIN || value.length > HANDLE_MAX || !HANDLE_PATTERN.test(value)) {
        return { ok: false, error: "handle_invalid" };
    }
    if (RESERVED_HANDLES.has(value)) return { ok: false, error: "handle_reserved" };
    return { ok: true, value };
}

const SKILLS: readonly string[] = SKILL_SLUGS;
const ROLES: readonly string[] = ORGANIZATION_ROLES;

export function validateSkill(raw: unknown): RuleResult<string> {
    return typeof raw === "string" && SKILLS.includes(raw) ? { ok: true, value: raw } : { ok: false, error: "skill_required" };
}

/** Optional extra skills: known slugs, no duplicates, not the primary one, at most SECONDARY_SKILLS_MAX. */
export function validateSecondarySkills(raw: unknown, primary: string): RuleResult<string[]> {
    if (raw === undefined || raw === null) return { ok: true, value: [] };
    if (!Array.isArray(raw)) return { ok: false, error: "skills_invalid" };
    const unique = [...new Set(raw)];
    if (unique.length > SECONDARY_SKILLS_MAX || unique.some((slug) => typeof slug !== "string" || !SKILLS.includes(slug) || slug === primary)) {
        return { ok: false, error: "skills_invalid" };
    }
    return { ok: true, value: unique as string[] };
}

export function validateOrganizationRole(raw: unknown): RuleResult<string> {
    return typeof raw === "string" && ROLES.includes(raw) ? { ok: true, value: raw } : { ok: false, error: "organization_role_required" };
}
