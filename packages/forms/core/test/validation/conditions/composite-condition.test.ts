import { describe, expect, it } from "vitest";

import { AnyFieldDefinition } from "../../../src/models/field-definition";
import { Condition } from "../../../src/validation/condition";
import { CompositeCondition } from "../../../src/validation/conditions/composite-condition";
import { LogicalOperator } from "../../../src/validation/logical-operator";
import { fakeRuleContext } from "../../fixtures/rule-context";
import { violatorFields } from "../../fixtures/citation-form";

/** The composite only asks its children for an answer, so a fake child is enough to test the combining. */
class FakeCondition extends Condition {
    constructor(private readonly answer: boolean, private readonly fields: ReadonlyArray<AnyFieldDefinition> = []) {
        super("FakeCondition");
    }

    public getFields(): ReadonlyArray<AnyFieldDefinition> {
        return this.fields;
    }

    public isSatisfied(): boolean {
        return this.answer;
    }
}

const yes = new FakeCondition(true);
const no = new FakeCondition(false);
const context = fakeRuleContext(undefined);

describe("CompositeCondition", () => {
    it("refuses to be built without any conditions", () => {
        expect(() => new CompositeCondition(LogicalOperator.and, []))
            .toThrowError("A composite condition requires at least one condition.");
        expect(() => CompositeCondition.all()).toThrowError("A composite condition requires at least one condition.");
    });

    describe("all", () => {
        it("is satisfied only when every condition is", () => {
            expect(CompositeCondition.all(yes, yes).isSatisfied(context)).toBe(true);
            expect(CompositeCondition.all(yes, no).isSatisfied(context)).toBe(false);
            expect(CompositeCondition.all(no, no).isSatisfied(context)).toBe(false);
        });
    });

    describe("any", () => {
        it("is satisfied when at least one condition is", () => {
            expect(CompositeCondition.any(no, yes).isSatisfied(context)).toBe(true);
            expect(CompositeCondition.any(yes, yes).isSatisfied(context)).toBe(true);
            expect(CompositeCondition.any(no, no).isSatisfied(context)).toBe(false);
        });
    });

    it("nests, so a group can combine groups", () => {
        expect(CompositeCondition.all(CompositeCondition.any(no, yes), yes).isSatisfied(context)).toBe(true);
        expect(CompositeCondition.all(CompositeCondition.any(no, no), yes).isSatisfied(context)).toBe(false);
    });

    it("reads every field its conditions read, through any nesting", () => {
        const name = new FakeCondition(true, [violatorFields.firstName]);
        const license = new FakeCondition(true, [violatorFields.driverLicenseNumber]);
        const birth = new FakeCondition(true, [violatorFields.dateOfBirth]);

        expect(CompositeCondition.all(name, CompositeCondition.any(license, birth)).getFields())
            .toEqual([violatorFields.firstName, violatorFields.driverLicenseNumber, violatorFields.dateOfBirth]);
    });

    it("hands back a copy of its conditions", () => {
        const condition = CompositeCondition.all(yes);

        condition.getConditions().push(no);

        expect(condition.getConditions()).toHaveLength(1);
    });
});
