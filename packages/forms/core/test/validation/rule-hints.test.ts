import { describe, expect, it } from "vitest";

import { ComparisonOperator, FieldValueCondition } from "../../src/validation/conditions/field-value-condition";
import { AlphanumericFieldRule } from "../../src/validation/rules/alphanumeric-field-rule";
import { CompositeRule } from "../../src/validation/rules/composite-rule";
import { DateComparisonRule } from "../../src/validation/rules/date-comparison-rule";
import { DateRangeFieldRule } from "../../src/validation/rules/date-range-field-rule";
import { DistinctFieldsRule } from "../../src/validation/rules/distinct-fields-rule";
import { MaxLengthFieldRule } from "../../src/validation/rules/max-length-field-rule";
import { NumberRangeFieldRule } from "../../src/validation/rules/number-range-field-rule";
import { PatternFieldRule } from "../../src/validation/rules/pattern-field-rule";
import { RequiredFieldRule } from "../../src/validation/rules/required-field-rule";
import { RequiredSelectionRule } from "../../src/validation/rules/required-selection-rule";
import { chargeFields, violatorFields } from "../fixtures/citation-form";

const isSpeeding = new FieldValueCondition(chargeFields.isSpeedingRelated, ComparisonOperator.equals, true);

describe("rule hints", () => {
    describe("each kind's own", () => {
        it.each([
            ["a required field", new RequiredFieldRule(violatorFields.firstName), "Required"],
            ["a length limit", new MaxLengthFieldRule(violatorFields.firstName, 0, 20), "Up to 20 characters"],
            ["a length range", new MaxLengthFieldRule(violatorFields.firstName, 2, 20), "2 to 20 characters"],
            ["a number range", new NumberRangeFieldRule(chargeFields.fineAmount, 1, 500), "From 1 to 500"],
            ["letters and numbers", new AlphanumericFieldRule(violatorFields.driverLicenseNumber), "Letters and numbers only"],
            ["no future date", DateRangeFieldRule.notInFuture(violatorFields.dateOfBirth), "Not in the future"],
            ["a future date", DateRangeFieldRule.inFuture(violatorFields.dateOfBirth), "After today"],
            ["an earliest date, by its UTC day", DateRangeFieldRule.notBefore(violatorFields.dateOfBirth, new Date(Date.UTC(1900, 0, 1))), "Not before 01/01/1900"],
            ["a choice", new RequiredSelectionRule(chargeFields.isSpeedingRelated, [chargeFields.isSpeedingRelated]), "Choose at least one"]
        ])("describes %s", (_, rule, text) => {
            expect(rule.getHints()).toEqual([{ conditions: [], field: rule.getHintFields()[0], text }]);
        });

        it("joins a date range's bounds", () => {
            const rule = new DateRangeFieldRule(violatorFields.dateOfBirth, { minimum: new Date(Date.UTC(1900, 0, 1)), notInFuture: true });

            expect(rule.getHints()[0].text).toBe("Not before 01/01/1900, not in the future");
        });

        it("names the other box a date is compared with, under the date's own box", () => {
            expect(DateComparisonRule.notAfter(violatorFields.dateOfBirth, violatorFields.firstName).getHints()).toEqual([{ conditions: [], field: violatorFields.dateOfBirth, text: "Not after First name" }]);
            expect(DateComparisonRule.notBefore(violatorFields.dateOfBirth, violatorFields.firstName).getHints()[0].text).toBe("Not before First name");
        });

        /** A pattern or a set of boxes doesn't describe itself well, so a form writes one where it helps. */
        it("gives none for a rule that doesn't describe itself", () => {
            expect(new PatternFieldRule(violatorFields.dateOfBirth, /^\d{2}\/\d{2}\/\d{4}$/).getHints()).toEqual([]);
            expect(new DistinctFieldsRule([violatorFields.firstName, violatorFields.driverLicenseNumber]).getHints()).toEqual([]);
        });
    });

    it("gives a written hint in place of its kind's own, under the same box", () => {
        expect(new RequiredFieldRule(violatorFields.firstName).withHint("As on the license").getHints()).toEqual([{ conditions: [], field: violatorFields.firstName, text: "As on the license" }]);
        expect(new PatternFieldRule(violatorFields.dateOfBirth, /x/).withHint("MM/DD/YYYY").getHints()[0].text).toBe("MM/DD/YYYY");
    });

    it("carries its condition, so the form shows it only while the condition holds", () => {
        expect(new RequiredFieldRule(chargeFields.offenseDescription).when(isSpeeding).getHints()[0].conditions).toEqual([isSpeeding]);
    });

    describe("a composite", () => {
        const required = new RequiredFieldRule(violatorFields.firstName);
        const limit = new MaxLengthFieldRule(violatorFields.firstName, 0, 20).when(isSpeeding);

        it("gives its rules' hints, each with its own conditions", () => {
            expect(CompositeRule.all(required, limit).getHints().map(hint => [hint.text, hint.conditions])).toEqual([["Required", []], ["Up to 20 characters", [isSpeeding]]]);
        });

        it("adds its own condition to theirs", () => {
            const gate = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isNotEmpty);

            expect(CompositeRule.all(required, limit).when(gate).getHints().map(hint => hint.conditions)).toEqual([[gate], [gate, isSpeeding]]);
        });

        it("gives a written hint once under each box its rules report against", () => {
            const rule = CompositeRule.all(required, new RequiredFieldRule(violatorFields.dateOfBirth), limit).withHint("Fill both");

            expect(rule.getHints()).toEqual([
                { conditions: [], field: violatorFields.firstName, text: "Fill both" },
                { conditions: [], field: violatorFields.dateOfBirth, text: "Fill both" }
            ]);
        });
    });
});
