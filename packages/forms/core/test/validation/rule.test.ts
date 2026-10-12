import { describe, expect, it } from "vitest";

import { FieldDefinition } from "../../src/models/field-definition";
import { PageCollection } from "../../src/models/page-collection";
import { StringFieldModel } from "../../src/models/string-field";
import { Condition } from "../../src/validation/condition";
import { ComparisonOperator, FieldValueCondition } from "../../src/validation/conditions/field-value-condition";
import { LogicalOperator } from "../../src/validation/logical-operator";
import { Rule } from "../../src/validation/rule";
import { RuleContext } from "../../src/validation/rule-context";
import { AlphanumericFieldRule } from "../../src/validation/rules/alphanumeric-field-rule";
import { CompositeRule } from "../../src/validation/rules/composite-rule";
import { DateComparisonRule } from "../../src/validation/rules/date-comparison-rule";
import { DateRangeFieldRule } from "../../src/validation/rules/date-range-field-rule";
import { DistinctFieldsRule } from "../../src/validation/rules/distinct-fields-rule";
import { FieldConditionRule } from "../../src/validation/rules/field-condition-rule";
import { LinkedPageRule } from "../../src/validation/rules/linked-page-rule";
import { MaxLengthFieldRule } from "../../src/validation/rules/max-length-field-rule";
import { NumberRangeFieldRule } from "../../src/validation/rules/number-range-field-rule";
import { PatternFieldRule } from "../../src/validation/rules/pattern-field-rule";
import { RequiredFieldRule } from "../../src/validation/rules/required-field-rule";
import { RequiredSelectionRule } from "../../src/validation/rules/required-selection-rule";
import { violatorFields } from "../fixtures/citation-form";
import { personFields, personUnitLink } from "../fixtures/linked-form";
import { fakeRuleContextFor } from "../fixtures/rule-context";
import { createRowsForm, rowFields, rowsDefinition, rowsPage, seatFields, titleFields } from "../fixtures/rows-form";

function text(name: string, value: string): StringFieldModel {
    return new StringFieldModel({ label: name, name, value: "" }).setValue(value);
}

describe("Rule.when", () => {
    const rule = new RequiredFieldRule(violatorFields.driverLicenseNumber);
    const onlyWhenNamed = new FieldValueCondition(violatorFields.firstName, ComparisonOperator.isNotEmpty);

    function context(firstName: string, licenceNumber: string) {
        return fakeRuleContextFor([
            [violatorFields.firstName, text("first-name", firstName)],
            [violatorFields.driverLicenseNumber, text("driver-license-number", licenceNumber)]
        ]);
    }

    /** The same `withChanges` invariant as everywhere else: gating a rule returns a copy rather than mutating it. */
    it("returns a new rule and leaves the original ungated", () => {
        const gated = rule.when(onlyWhenNamed);

        expect(gated).not.toBe(rule);
        expect(gated.condition).toBe(onlyWhenNamed);
        expect(rule.condition).toBeUndefined();
    });

    it("keeps the original's type and message", () => {
        const gated = rule.when(onlyWhenNamed);

        expect(gated).toBeInstanceOf(RequiredFieldRule);
        expect(gated.message).toBe("This field is required.");
    });

    it("evaluates the rule when its condition is satisfied", () => {
        expect(rule.when(onlyWhenNamed).validate(context("Dana", ""))).toHaveLength(1);
    });

    it("reports nothing when its condition is not satisfied", () => {
        expect(rule.when(onlyWhenNamed).validate(context("", ""))).toHaveLength(0);
    });

    it("still reports nothing when the gated rule would have passed anyway", () => {
        expect(rule.when(onlyWhenNamed).validate(context("", "12345"))).toHaveLength(0);
    });

    it("leaves the ungated original reporting either way", () => {
        expect(rule.validate(context("", ""))).toHaveLength(1);
    });
});

describe("Rule.getSectionCollection", () => {
    const named = new FieldValueCondition(rowFields.name, ComparisonOperator.isNotEmpty);

    it("is the rows a rule on a row field holds", () => {
        expect(new RequiredFieldRule(rowFields.name).getSectionCollection()).toBe(rowsDefinition);
        expect(FieldConditionRule.blank(rowFields.name).getSectionCollection()).toBe(rowsDefinition);
    });

    it("is none for a rule on ordinary fields", () => {
        expect(new RequiredFieldRule(titleFields.title).getSectionCollection()).toBeUndefined();
    });

    /** A passenger's date of birth against the collision date, say: the row's is read from the row, the other as before. */
    it("is the rows when a rule compares a row field with an ordinary one", () => {
        expect(new DateComparisonRule(rowFields.name, "notAfter", titleFields.title).getSectionCollection()).toBe(rowsDefinition);
    });

    it("is found whatever the rule keeps its fields in: a list, an anchor and a group, or the rules it combines", () => {
        expect(new DistinctFieldsRule([rowFields.name, rowFields.number]).getSectionCollection()).toBe(rowsDefinition);
        expect(new RequiredSelectionRule(rowFields.belted, [rowFields.belted]).getSectionCollection()).toBe(rowsDefinition);
        expect(new CompositeRule(LogicalOperator.and, [new RequiredFieldRule(titleFields.title), new RequiredFieldRule(rowFields.name)]).getSectionCollection()).toBe(rowsDefinition);
    });

    it("is none for a page link's rule, whose fields are ordinary ones", () => {
        expect(new LinkedPageRule(personUnitLink, "linked", personFields.name).getSectionCollection()).toBeUndefined();
    });

    /** The gate reads whatever row the rule is on, so it says nothing about which rows those are. */
    it("ignores a field the rule only reads through its gate", () => {
        expect(new RequiredFieldRule(titleFields.title).when(named).getSectionCollection()).toBeUndefined();
    });

    it("refuses a rule reading the rows of two collections, naming both", () => {
        expect(() => new DistinctFieldsRule([rowFields.name, seatFields.label]).getSectionCollection()).toThrow("reads the rows of rows and seats");
    });
});

describe("Rule.validate", () => {
    /** A context on the rows form's only page, bound to the row given. */
    async function contextOn(sectionOrdinal?: number): Promise<RuleContext> {
        const form = await createRowsForm();
        return new RuleContext(form, form.get<PageCollection>(rowsPage).pages[0], sectionOrdinal);
    }

    it("says which row each issue was found on, for every rule", async () => {
        const context = await contextOn(2);

        expect(new RequiredFieldRule(rowFields.name).validate(context).map(issue => issue.sectionOrdinal)).toEqual([2]);
        expect(new DistinctFieldsRule([rowFields.name, rowFields.number]).validate(context).map(issue => issue.sectionOrdinal)).toEqual([]);
        expect(new CompositeRule(LogicalOperator.and, [new RequiredFieldRule(rowFields.name), new RequiredFieldRule(rowFields.number)]).validate(context)
            .map(issue => issue.sectionOrdinal)).toEqual([2, 2]);
    });

    it("leaves the row out of an issue found on no row", async () => {
        const [issue] = new RequiredFieldRule(titleFields.title).validate(await contextOn());

        expect("sectionOrdinal" in issue).toBe(false);
    });
});

describe("a rule's members", () => {
    /** Whether a member is one of the kinds the base looks through for fields, as `RuleMember` in rule.ts names them. */
    function isRuleMember(member: unknown): boolean {
        if (member === undefined || ["string", "number", "boolean"].includes(typeof member)) {
            return true;
        }
        if (member instanceof FieldDefinition || member instanceof Rule || member instanceof Condition || member instanceof RegExp) {
            return true;
        }
        if (Array.isArray(member)) {
            return member.every(isRuleMember);
        }
        if (typeof member === "object" && member !== null) {
            const values = Object.values(member);
            // a page link, or a rule's settings kept together
            return ("from" in member && member.from instanceof FieldDefinition) || values.every(value => value instanceof Date || value === undefined || ["string", "number", "boolean"].includes(typeof value));
        }

        return false;
    }

    /** One of each rule core has, gated so its condition is among its members. */
    const rules: ReadonlyArray<Rule> = [
        new AlphanumericFieldRule(rowFields.name),
        new CompositeRule(LogicalOperator.or, [new RequiredFieldRule(rowFields.name)]),
        new DateComparisonRule(rowFields.name, "notBefore", titleFields.title),
        new DateRangeFieldRule(rowFields.name, { minimum: new Date(0), notInFuture: true }),
        new DistinctFieldsRule([rowFields.name, rowFields.number]),
        FieldConditionRule.oneOf(rowFields.seat, ["22"]),
        new LinkedPageRule(personUnitLink, "unique", personFields.name),
        new MaxLengthFieldRule(rowFields.name, 0, 10),
        new NumberRangeFieldRule(rowFields.number, 0, 9),
        new PatternFieldRule(rowFields.name, /^\w+$/),
        new RequiredFieldRule(rowFields.name),
        new RequiredSelectionRule(rowFields.belted, [rowFields.belted])
    ].map(rule => rule.when(new FieldValueCondition(rowFields.name, ComparisonOperator.isNotEmpty)));

    /** A member of a kind the base does not know would be skipped quietly; this makes adding one a change to `RuleMember` too. */
    it.each(rules.map(rule => [rule.constructor.name, rule] as const))("keeps nothing but the kinds the base looks through, in %s", (_, rule) => {
        const unknown = Object.entries(rule).filter(([, member]) => !isRuleMember(member)).map(([key]) => key);

        expect(unknown).toEqual([]);
    });
});
