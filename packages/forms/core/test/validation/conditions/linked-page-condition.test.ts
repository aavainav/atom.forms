import { describe, expect, it } from "vitest";

import { ComparisonOperator, FieldValueCondition } from "../../../src/validation/conditions/field-value-condition";
import { LinkedPageCondition } from "../../../src/validation/conditions/linked-page-condition";
import { RuleContext } from "../../../src/validation/rule-context";
import { createLinkedForm, personFields, personPage, personUnitLink, unitFields, unitPage } from "../../fixtures/linked-form";

/** A car as the first unit and a motorcycle as the second, with the first person on the motorcycle and the second on the car: no unit's page order matches its person's. */
function crash() {
    return createLinkedForm(
        [{ id: "unit-a", type: "car" }, { id: "unit-b", type: "motorcycle" }],
        [{ name: "Dana", unitId: "unit-b" }, { name: "Alex", unitId: "unit-a" }, { name: "Sam", unitId: "" }]
    );
}

describe("LinkedPageCondition", () => {
    // a text field keeps capitals, so the condition names it so
    const isOnMotorcycle = new LinkedPageCondition(personUnitLink, new FieldValueCondition(unitFields.unitType, ComparisonOperator.equals, "MOTORCYCLE"));

    /** Without the link, a person's rule reading a unit field would read the first unit page whoever's it is. */
    it("reads the person's own unit, not the first unit page", async () => {
        const form = await crash();
        const [dana, alex] = form.getPagesFor(personPage);

        expect(isOnMotorcycle.isSatisfied(new RuleContext(form, dana))).toBe(true);
        expect(isOnMotorcycle.isSatisfied(new RuleContext(form, alex))).toBe(false);
    });

    it("reads the fields its condition reads, on the linked page", () => {
        expect(isOnMotorcycle.getFields()).toEqual([unitFields.unitType]);
    });

    it("is never satisfied for a person linked to no unit", async () => {
        const form = await crash();
        const sam = form.getPagesFor(personPage)[2];
        const isOnAnything = new LinkedPageCondition(personUnitLink, new FieldValueCondition(unitFields.unitType, ComparisonOperator.isNotEmpty));

        expect(isOnAnything.isSatisfied(new RuleContext(form, sam))).toBe(false);
    });

    it("follows the link from the unit side, to the person pointing at it", async () => {
        const form = await crash();
        const [car, motorcycle] = form.getPagesFor(unitPage);
        const isDanas = new LinkedPageCondition(personUnitLink, new FieldValueCondition(personFields.name, ComparisonOperator.equals, "DANA"));

        expect(isDanas.isSatisfied(new RuleContext(form, motorcycle))).toBe(true);
        expect(isDanas.isSatisfied(new RuleContext(form, car))).toBe(false);
    });
});
