import { describe, expect, it } from "vitest";
import { ACCOUNT_TYPES } from "@/db/schema/profile";
import { ROLES } from "@/modules/showcase/schema";
import { coffeeDenial, likeDenial, visibleActions, type Actor, type CardTarget } from "./policy";

const card: CardTarget = { id: "card_1", ownerId: "owner", openToCoffee: true };
const actor = (accountType: Actor["accountType"], overrides: Partial<Actor> = {}): Actor => ({
    id: `${accountType}_1`,
    accountType,
    emailVerified: true,
    ...overrides,
});

describe("account types", () => {
    it("database and domain lists match", () => {
        expect([...ACCOUNT_TYPES].sort()).toEqual([...ROLES].sort());
    });
});

describe("visible actions", () => {
    it("viewer and talent see like only", () => {
        expect(visibleActions("viewer", false)).toEqual({ like: true, coffee: false, delete: false });
        expect(visibleActions("talent", false)).toEqual({ like: true, coffee: false, delete: false });
    });
    it("business sees coffee only", () => {
        expect(visibleActions("business", false)).toEqual({ like: false, coffee: true, delete: false });
    });
    it("on your own card there is no like or coffee, only delete", () => {
        for (const type of ROLES) expect(visibleActions(type, true)).toEqual({ like: false, coffee: false, delete: true });
    });
});

describe("server rules", () => {
    it("like: viewer and talent allowed, business refused", () => {
        expect(likeDenial(actor("viewer"), card)).toBeNull();
        expect(likeDenial(actor("talent"), card)).toBeNull();
        expect(likeDenial(actor("business"), card)).toBe("role");
    });
    it("coffee: business allowed, viewer and talent refused", () => {
        expect(coffeeDenial(actor("business"), card)).toBeNull();
        expect(coffeeDenial(actor("viewer"), card)).toBe("role");
        expect(coffeeDenial(actor("talent"), card)).toBe("role");
    });
    it("coffee needs an open card", () => {
        expect(coffeeDenial(actor("business"), { ...card, openToCoffee: false })).toBe("closed");
    });
    it("own card and unverified email are refused", () => {
        expect(likeDenial(actor("viewer", { id: "owner" }), card)).toBe("own_card");
        expect(coffeeDenial(actor("business", { id: "owner" }), card)).toBe("own_card");
        expect(likeDenial(actor("viewer", { emailVerified: false }), card)).toBe("unverified");
        expect(coffeeDenial(actor("business", { emailVerified: false }), card)).toBe("unverified");
    });
});
