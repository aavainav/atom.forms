import { describe, expect, it } from "vitest";

import { ComparisonOperator, FieldValueCondition } from "../../../../src/models/validation/conditions/field-value-condition";
import { FieldConditionRule } from "../../../../src/models/validation/rules/field-condition-rule";
import { OptionFieldModel } from "../../../../src/models/option-field";
import { RuleIssueSeverity } from "../../../../src/models/validation/rule-issue";
import { StringFieldModel } from "../../../../src/models/string-field";
import { chargeFields, violatorFields } from "../../../fixtures/citation-form";
import { stubRuleContext, stubRuleContextFor } from "../../../fixtures/rule-context";

function option(value: string): OptionFieldModel {
    return new OptionFieldModel({ label: "Offense code", name: "offense-code", value: "" }).setValue({ value, description: value });
}

function text(value: string): StringFieldModel {
    return new StringFieldModel({ label: "Offense description", name: "offense-description", value: "" }).setValue(value);
}

describe("FieldConditionRule", () => {
    describe("oneOf", () => {
        const rule = FieldConditionRule.oneOf(chargeFields.offenseCode, ["1"], "Must be 1");

        it("passes a field holding one of the codes", () => {
            expect(rule.validate(stubRuleContext(option("1")))).toEqual([]);
        });

        it("reports a field holding any other code, against that field", () => {
            const field = option("2");

            expect(rule.validate(stubRuleContext(field))).toEqual([expect.objectContaining({ field, message: "Must be 1", severity: RuleIssueSeverity.error })]);
        });

        /** A blank box is the required rule's concern, not this rule's. */
        it("passes a blank field", () => {
            expect(rule.validate(stubRuleContext(new OptionFieldModel({ label: "Offense code", name: "offense-code", value: "" })))).toEqual([]);
        });
    });

    describe("noneOf", () => {
        const rule = FieldConditionRule.noneOf(chargeFields.offenseCode, ["24"], "Not 24", RuleIssueSeverity.warning);

        it("passes a field holding none of the codes", () => {
            expect(rule.validate(stubRuleContext(option("08")))).toEqual([]);
        });

        it("reports a field holding one, at the severity given", () => {
            expect(rule.validate(stubRuleContext(option("24")))).toEqual([expect.objectContaining({ severity: RuleIssueSeverity.warning })]);
        });
    });

    describe("blank", () => {
        const rule = FieldConditionRule.blank(chargeFields.offenseDescription, "Leave it blank");

        it("passes a blank field", () => {
            expect(rule.validate(stubRuleContext(text("")))).toEqual([]);
        });

        it("reports a filled one", () => {
            expect(rule.validate(stubRuleContext(text("Speeding")))).toEqual([expect.objectContaining({ message: "Leave it blank" })]);
        });
    });

    /** The requirement may read another field, and the rule's own `when` gates it on a third, as the TR-310's "towed when disabled" does. */
    it("reads other fields through its requirement and its gate", () => {
        const rule = new FieldConditionRule(
            chargeFields.offenseCode,
            new FieldValueCondition(violatorFields.firstName, ComparisonOperator.equals, "Dana"),
            "Only for Dana"
        ).when(new FieldValueCondition(chargeFields.offenseDescription, ComparisonOperator.isNotEmpty));

        const context = (name: string, description: string) => stubRuleContextFor([
            [chargeFields.offenseCode, option("1")],
            [violatorFields.firstName, text(name)],
            [chargeFields.offenseDescription, text(description)]
        ]);

        expect(rule.validate(context("Dana", "Speeding"))).toEqual([]);
        expect(rule.validate(context("Alex", "Speeding"))).toHaveLength(1);
        expect(rule.validate(context("Alex", ""))).toEqual([]);
    });

    it("reports nothing when its field cannot be resolved", () => {
        expect(FieldConditionRule.oneOf(chargeFields.offenseCode, ["1"]).validate(stubRuleContext(undefined))).toEqual([]);
    });

    it("is evaluated once for the form only when its field is in a shared section", () => {
        expect(FieldConditionRule.blank(violatorFields.firstName).isShared()).toBe(true);
        expect(FieldConditionRule.blank(chargeFields.offenseCode).isShared()).toBe(false);
    });
});
