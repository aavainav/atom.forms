import { describe, expect, it } from "vitest";

import { dateMask, heightMask, phoneMask, timeMask, zipCodeMask, IInputMask } from "../../src/components/field-input/input-mask";
import { createMaskFormatter, getMaskSymbols } from "../../src/components/field-input/mask-formatter";

/** What the box shows as each character is typed in turn. */
function typing(mask: IInputMask, typed: string): string | undefined {
    return createMaskFormatter(mask)(typed, { partial: true });
}

/** What the box is left with when it loses focus. */
function leaving(mask: IInputMask, typed: string): string | undefined {
    return createMaskFormatter(mask)(typed, { partial: false });
}

describe("input masks", () => {
    it.each<[string, IInputMask, string, string]>([
        ["a bracketed phone number", phoneMask("(###) ###-####"), "8035551234", "(803) 555-1234"],
        ["a dashed phone number", phoneMask("###-###-####"), "8035551234", "803-555-1234"],
        ["a phone number as digits", phoneMask("##########"), "8035551234", "8035551234"],
        ["a month-first date", dateMask("MM/dd/yyyy"), "10062026", "10/06/2026"],
        ["a year-first date", dateMask("yyyy-MM-dd"), "20261006", "2026-10-06"],
        ["a time without the colon", timeMask("HHmm"), "1638", "1638"],
        ["a time with the colon", timeMask("HH:mm"), "1638", "16:38"],
        ["a ZIP+4", zipCodeMask, "292011234", "29201-1234"]
    ])("fills the shape of %s as it is typed", (_, mask, typed, shown) => {
        expect(typing(mask, typed)).toBe(shown);
    });

    it("writes punctuation in only once the next character comes, never trailing on its own", () => {
        expect(typing(phoneMask("(###) ###-####"), "803")).toBe("(803");
        expect(typing(dateMask("MM/dd/yyyy"), "10")).toBe("10");
        expect(typing(zipCodeMask, "29201")).toBe("29201");
    });

    it("refuses a letter in a slot for digits", () => {
        expect(typing(dateMask("MM/dd/yyyy"), "1a")).toBeUndefined();
    });

    it("refuses anything past the end of the shape", () => {
        expect(typing(timeMask("HHmm"), "16385")).toBeUndefined();
    });

    it("reads a pasted value the same whatever punctuation it came with", () => {
        expect(typing(phoneMask("(###) ###-####"), "803.555.1234")).toBe("(803) 555-1234");
        expect(typing(phoneMask("###-###-####"), "(803) 555-1234")).toBe("803-555-1234");
    });

    it("takes a ZIP of five digits or nine as finished, but not one in between", () => {
        expect(leaving(zipCodeMask, "29201")).toBe("29201");
        expect(leaving(zipCodeMask, "292011234")).toBe("29201-1234");
        expect(leaving(zipCodeMask, "2920112")).toBeUndefined();
    });

    it("leaves an unfinished value alone when the box loses focus, for the rules to flag", () => {
        expect(leaving(dateMask("MM/dd/yyyy"), "100")).toBeUndefined();
        expect(leaving(dateMask("MM/dd/yyyy"), "")).toBe("");
    });

    describe("a height", () => {
        it("closes a height of two-digit inches as the box is left", () => {
            expect(typing(heightMask, "509")).toBe("5'09");
            expect(leaving(heightMask, "509")).toBe("5'09\"");
            expect(leaving(heightMask, "511")).toBe("5'11\"");
        });

        it("lets a backspace take the closing mark off, rather than putting it straight back", () => {
            expect(typing(heightMask, "5'09")).toBe("5'09");
        });

        it("takes one-digit inches, closing them as the box is left", () => {
            expect(typing(heightMask, "59")).toBe("5'9");
            expect(leaving(heightMask, "59")).toBe("5'9\"");
        });

        it("shows a height kept with one-digit inches as it was kept", () => {
            expect(typing(heightMask, "5'9\"")).toBe("5'9\"");
        });

        it("leaves feet alone, with no inches, for the rules to flag", () => {
            expect(leaving(heightMask, "5")).toBeUndefined();
        });
    });

    it("makes letters capitals as they are typed, when the mask says to", () => {
        expect(typing({ inputMode: "text", pattern: "***", uppercase: true }, "ab1")).toBe("AB1");
    });

    it("names the characters the shape writes in, for the caret to step over", () => {
        expect(getMaskSymbols(phoneMask("(###) ###-####"))).toEqual(["(", ")", " ", "-"]);
        expect(getMaskSymbols(timeMask("HHmm"))).toEqual([]);
    });

    describe("a length range", () => {
        const coordinate: IInputMask = { inputMode: "numeric", isLengthRange: true, minSlots: 4, pattern: "##.####" };

        it("accepts any length from its shorter one up to the whole shape as the box is left", () => {
            expect(leaving(coordinate, "3401")).toBe("34.01");
            expect(leaving(coordinate, "34012")).toBe("34.012");
            expect(leaving(coordinate, "340123")).toBe("34.0123");
        });

        it("refuses one shorter than its shorter length, and one past the whole shape", () => {
            expect(leaving(coordinate, "340")).toBeUndefined();
            expect(typing(coordinate, "3401234")).toBeUndefined();
        });

        it("writes a leading sign in, so only the digits are typed", () => {
            expect(leaving({ inputMode: "numeric", isLengthRange: true, minSlots: 4, pattern: "-##.####" }, "8098")).toBe("-80.98");
        });

        /** Off by default, so a ZIP is still five digits or nine and nothing between. */
        it("leaves a mask without one to its two lengths", () => {
            expect(leaving(zipCodeMask, "2920112")).toBeUndefined();
        });
    });
});
