import { describe, expect, it } from "vitest";
import { isRtlText, runsOf } from "./bidi";

describe("share-image text direction", () => {
    it("takes the paragraph direction from the first letter", () => {
        expect(isRtlText("ليلى حسن")).toBe(true);
        expect(isRtlText("Layla Hassan")).toBe(false);
        expect(isRtlText("  123 ليلى")).toBe(true);
        expect(isRtlText("")).toBe(false);
        expect(isRtlText("123")).toBe(false);
    });
    it("groups words into runs of one direction", () => {
        expect(runsOf("ليلى حسن")).toEqual([{ rtl: true, words: ["ليلى", "حسن"] }]);
        expect(runsOf("Layla Hassan")).toEqual([{ rtl: false, words: ["Layla", "Hassan"] }]);
        expect(runsOf("مصممة Design Lead")).toEqual([
            { rtl: true, words: ["مصممة"] },
            { rtl: false, words: ["Design", "Lead"] },
        ]);
    });
    it("keeps numbers and symbols with the run before them", () => {
        expect(runsOf("مصممة · 2026")).toEqual([{ rtl: true, words: ["مصممة", "·", "2026"] }]);
        expect(runsOf("Design · 2026")).toEqual([{ rtl: false, words: ["Design", "·", "2026"] }]);
    });
});
