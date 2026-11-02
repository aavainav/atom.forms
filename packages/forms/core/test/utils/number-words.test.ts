import { describe, expect, it } from "vitest";

import { toDigits } from "../../src/utils/number-words";

describe("toDigits", () => {
    it("reads a number word as its digits", () => {
        expect(toDigits("two")).toBe("2");
        expect(toDigits("twenty")).toBe("20");
    });

    it("leaves any other word as it was", () => {
        expect(toDigits("rain")).toBe("rain");
        expect(toDigits("02")).toBe("02");
    });
});
