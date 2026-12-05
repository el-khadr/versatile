import { describe, expect, it } from "vitest";
import { BADGE_PRECEDENCE, BADGE_TYPES, VISIBLE_BADGE_TYPES } from "./types";
import { pickTopBadge } from "./select";

const NOW = new Date("2026-12-01T00:00:00.000Z");
const live = (type: string) => ({ type, status: "active", expiresAt: null });

describe("badge constants", () => {
    it("precedence covers every type exactly once", () => {
        expect([...BADGE_PRECEDENCE].sort()).toEqual([...BADGE_TYPES].sort());
    });
    it("only identity is visible today", () => {
        expect([...VISIBLE_BADGE_TYPES]).toEqual(["identity"]);
    });
});

describe("pickTopBadge", () => {
    it("returns null with no badges", () => {
        expect(pickTopBadge([], NOW)).toBeNull();
    });
    it("returns the identity badge when active", () => {
        expect(pickTopBadge([live("identity")], NOW)).toBe("identity");
    });
    it("ignores badges that are not visible yet", () => {
        expect(pickTopBadge([live("paid"), live("hired"), live("contributor")], NOW)).toBeNull();
        expect(pickTopBadge([live("contributor"), live("identity")], NOW)).toBe("identity");
    });
    it("ignores revoked, past and expired badges", () => {
        expect(pickTopBadge([{ type: "identity", status: "revoked", expiresAt: null }], NOW)).toBeNull();
        expect(pickTopBadge([{ type: "identity", status: "past", expiresAt: null }], NOW)).toBeNull();
        expect(pickTopBadge([{ type: "identity", status: "active", expiresAt: new Date("2026-11-30T00:00:00.000Z") }], NOW)).toBeNull();
        expect(pickTopBadge([{ type: "identity", status: "active", expiresAt: new Date("2027-01-01T00:00:00.000Z") }], NOW)).toBe("identity");
    });
});
