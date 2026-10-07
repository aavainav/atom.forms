import { describe, expect, it } from "vitest";

import { StringFieldModel } from "../../src/models/string-field";
import { DateRangeFieldRule } from "../../src/models/validation/rules/date-range-field-rule";
import { formatIsoDate, formatMilitaryTime, formatUsDate, militaryTimePattern } from "../../src/utils/date-time-format";
import { violatorFields } from "../fixtures/citation-form";
import { stubRuleContext } from "../fixtures/rule-context";

/** A day early in the month and the year, so a part that is not padded shows. */
const earlyMorning = new Date(2026, 0, 5, 7, 3);

/** Whether `DateRangeFieldRule` reads the text as a date before 2026: it skips one it cannot parse, so an issue means it parsed. */
function isParsedAsBefore2026(text: string): boolean {
    const rule = DateRangeFieldRule.notBefore(violatorFields.firstName, new Date(Date.UTC(2026, 0, 1)), "Too early");
    const field = new StringFieldModel({ label: "Date", name: "date", value: "" }).setValue(text);

    return rule.validate(stubRuleContext(field)).length > 0;
}

describe("formatIsoDate", () => {
    it("writes YYYY-MM-DD, padding the month and day", () => {
        expect(formatIsoDate(earlyMorning)).toBe("2026-01-05");
    });

    it("writes what DateRangeFieldRule parses", () => {
        expect(isParsedAsBefore2026(formatIsoDate(new Date(2025, 11, 31)))).toBe(true);
    });
});

describe("formatUsDate", () => {
    it("writes MM/DD/YYYY, padding the month and day", () => {
        expect(formatUsDate(earlyMorning)).toBe("01/05/2026");
    });

    it("writes what DateRangeFieldRule parses", () => {
        expect(isParsedAsBefore2026(formatUsDate(new Date(2025, 11, 31)))).toBe(true);
    });
});

describe("formatMilitaryTime", () => {
    it("writes HHmm, padding the hour and minute", () => {
        expect(formatMilitaryTime(earlyMorning)).toBe("0703");
    });

    it("writes midnight as 0000 and the last minute of the day as 2359", () => {
        expect(formatMilitaryTime(new Date(2026, 0, 5, 0, 0))).toBe("0000");
        expect(formatMilitaryTime(new Date(2026, 0, 5, 23, 59))).toBe("2359");
    });

    it("writes what militaryTimePattern accepts", () => {
        expect(militaryTimePattern.test(formatMilitaryTime(earlyMorning))).toBe(true);
    });
});

describe("militaryTimePattern", () => {
    it("accepts 0000 to 2359", () => {
        expect(militaryTimePattern.test("0000")).toBe(true);
        expect(militaryTimePattern.test("2359")).toBe(true);
    });

    it("refuses an hour past 23, a minute past 59, a colon or a meridiem", () => {
        expect(militaryTimePattern.test("2400")).toBe(false);
        expect(militaryTimePattern.test("1260")).toBe(false);
        expect(militaryTimePattern.test("07:37")).toBe(false);
        expect(militaryTimePattern.test("8:15 AM")).toBe(false);
    });
});
