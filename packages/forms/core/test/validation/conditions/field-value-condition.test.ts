import { describe, expect, it } from "vitest";

import { ComparisonOperator, FieldValueCondition } from "../../../src/validation/conditions/field-value-condition";
import { NumberFieldModel } from "../../../src/models/number-field";
import { OptionFieldModel } from "../../../src/models/option-field";
import { StringFieldModel } from "../../../src/models/string-field";
import { fakeRuleContext } from "../../fixtures/rule-context";
import { chargeFields, violatorFields } from "../../fixtures/citation-form";

const spec = { label: "First name", name: "first-name", value: "" };

function text(value: string): StringFieldModel {
    return new StringFieldModel(spec).setValue(value);
}

function option(value: string, description: string): OptionFieldModel {
    return new OptionFieldModel({ label: "Offense code", name: "offense-code", value: "" }).setValue({ value, description });
}

describe("FieldValueCondition", () => {
    it("reads its one field", () => {
        expect(new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isEmpty).getFields()).toEqual([violatorFields.firstName]);
    });

    describe("equals", () => {
        const condition = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.equals, "Dana");

        it("is satisfied when the values match", () => {
            expect(condition.isSatisfied(fakeRuleContext(text("Dana")))).toBe(true);
        });

        it("is not satisfied when they differ", () => {
            expect(condition.isSatisfied(fakeRuleContext(text("Alex")))).toBe(false);
        });
    });

    describe("notEquals", () => {
        const condition = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.notEquals, "Dana");

        it("is satisfied when the values differ", () => {
            expect(condition.isSatisfied(fakeRuleContext(text("Alex")))).toBe(true);
        });

        it("is not satisfied when they match", () => {
            expect(condition.isSatisfied(fakeRuleContext(text("Dana")))).toBe(false);
        });
    });

    describe("isEmpty and isNotEmpty", () => {
        it("reads emptiness from the field rather than comparing a value", () => {
            const isEmpty = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isEmpty);
            const isNotEmpty = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isNotEmpty);

            expect(isEmpty.isSatisfied(fakeRuleContext(new StringFieldModel(spec)))).toBe(true);
            expect(isEmpty.isSatisfied(fakeRuleContext(text("Dana")))).toBe(false);

            expect(isNotEmpty.isSatisfied(fakeRuleContext(text("Dana")))).toBe(true);
            expect(isNotEmpty.isSatisfied(fakeRuleContext(new StringFieldModel(spec)))).toBe(false);
        });

        /** The condition follows the field's own rule rather than a literal: a blank number is empty, and a real zero is not. */
        it("follows the field's own notion of empty, so a blank number is empty and zero is not", () => {
            const isEmpty = new FieldValueCondition(chargeFields.fineAmount, ComparisonOperator.isEmpty);
            const amount = new NumberFieldModel({ label: "Fine amount", name: "fine-amount", value: null });

            expect(isEmpty.isSatisfied(fakeRuleContext(amount))).toBe(true);
            expect(isEmpty.isSatisfied(fakeRuleContext(amount.setValue(0)))).toBe(false);
            expect(isEmpty.isSatisfied(fakeRuleContext(amount.setValue(50)))).toBe(false);
        });
    });

    /** An option field holds a value/description pair, and it is the code that a condition compares against. */
    describe("an option field", () => {
        it("compares against the code rather than the pair", () => {
            const condition = new FieldValueCondition(chargeFields.offenseCode, ComparisonOperator.equals, "A");

            expect(condition.isSatisfied(fakeRuleContext(option("A", "Alpha")))).toBe(true);
            expect(condition.isSatisfied(fakeRuleContext(option("B", "Bravo")))).toBe(false);
        });

        it("unwraps both sides, so a pair may be given as the expected value", () => {
            const condition = new FieldValueCondition(
                chargeFields.offenseCode,
                ComparisonOperator.equals,
                { value: "A", description: "Alpha" });

            expect(condition.isSatisfied(fakeRuleContext(option("A", "something else")))).toBe(true);
        });
    });

    describe("in and notIn", () => {
        const isListed = new FieldValueCondition(chargeFields.offenseCode, ComparisonOperator.in, ["A", "C"]);
        const isNotListed = new FieldValueCondition(chargeFields.offenseCode, ComparisonOperator.notIn, ["A", "C"]);

        it("is satisfied when the code is one of those listed", () => {
            expect(isListed.isSatisfied(fakeRuleContext(option("C", "Charlie")))).toBe(true);
            expect(isListed.isSatisfied(fakeRuleContext(option("B", "Bravo")))).toBe(false);
        });

        it("is satisfied when the code is none of those listed", () => {
            expect(isNotListed.isSatisfied(fakeRuleContext(option("B", "Bravo")))).toBe(true);
            expect(isNotListed.isSatisfied(fakeRuleContext(option("A", "Alpha")))).toBe(false);
        });

        /** A blank field holds none of the codes, as it equals none of them for `notEquals`. */
        it("counts a blank field as holding none of the codes", () => {
            expect(isListed.isSatisfied(fakeRuleContext(new StringFieldModel(spec)))).toBe(false);
            expect(isNotListed.isSatisfied(fakeRuleContext(new StringFieldModel(spec)))).toBe(true);
        });

        it("reads a plain value too", () => {
            const condition = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.in, ["Dana", "Alex"]);

            expect(condition.isSatisfied(fakeRuleContext(text("Alex")))).toBe(true);
        });

        it("reads numeric codes", () => {
            const condition = new FieldValueCondition(chargeFields.fineAmount, ComparisonOperator.in, [25, 50]);
            const amount = new NumberFieldModel({ label: "Fine amount", name: "fine-amount", value: null });

            expect(condition.isSatisfied(fakeRuleContext(amount.setValue(50)))).toBe(true);
            expect(condition.isSatisfied(fakeRuleContext(amount.setValue(75)))).toBe(false);
        });
    });

    /** An unresolvable field leaves the condition unsatisfied for every operator, `notEquals` and `notIn` included. */
    it("is unsatisfied for every operator when the field cannot be resolved", () => {
        const conditions = [
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.equals, "Dana"),
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.notEquals, "Dana"),
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isEmpty),
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isNotEmpty),
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.in, ["Dana"]),
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.notIn, ["Dana"])
        ];

        for (const condition of conditions) {
            expect(condition.isSatisfied(fakeRuleContext(undefined))).toBe(false);
        }
    });
});
