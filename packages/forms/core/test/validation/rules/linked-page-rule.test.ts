import { describe, expect, it } from "vitest";

import { RuleContext } from "../../../src/validation/rule-context";
import { RuleIssueSeverity } from "../../../src/validation/rule-issue";
import { LinkedPageRule } from "../../../src/validation/rules/linked-page-rule";
import { createLinkedForm, personFields, personPage, personUnitLink, unitPage } from "../../fixtures/linked-form";

describe("LinkedPageRule", () => {
    describe("linked", () => {
        const rule = LinkedPageRule.linked(personUnitLink, personFields.unitNumber, "Person is not linked to a unit");

        it("passes a person pointing at a unit the report holds", async () => {
            const form = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "unit-a" }]);

            expect(rule.validate(new RuleContext(form, form.getPagesFor(personPage)[0]))).toEqual([]);
        });

        /** The reference is hidden, so the issue goes on the box the officer can see. */
        it("reports a person pointing at nothing, against the anchor box", async () => {
            const form = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "" }]);
            const page = form.getPagesFor(personPage)[0];

            expect(rule.validate(new RuleContext(form, page))).toEqual([expect.objectContaining({
                field: page.getFields(personFields.unitNumber)[0],
                message: "Person is not linked to a unit",
                severity: RuleIssueSeverity.error
            })]);
        });

        it("reports a person pointing at a unit the report no longer holds", async () => {
            const form = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "unit-gone" }]);

            expect(rule.validate(new RuleContext(form, form.getPagesFor(personPage)[0]))).toHaveLength(1);
        });
    });

    describe("unique", () => {
        const rule = LinkedPageRule.unique(personUnitLink, personFields.unitNumber, "Another person is linked to this unit");

        it("reports each of two persons pointing at the same unit", async () => {
            const form = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "unit-a" }, { name: "Alex", unitId: "unit-a" }]);
            const [dana, alex] = form.getPagesFor(personPage);

            expect(rule.validate(new RuleContext(form, dana))).toHaveLength(1);
            expect(rule.validate(new RuleContext(form, alex))).toHaveLength(1);
        });

        it("passes persons on units of their own", async () => {
            const form = await createLinkedForm(
                [{ id: "unit-a", type: "car" }, { id: "unit-b", type: "car" }],
                [{ name: "Dana", unitId: "unit-a" }, { name: "Alex", unitId: "unit-b" }]
            );

            expect(form.getPagesFor(personPage).flatMap(page => rule.validate(new RuleContext(form, page)))).toEqual([]);
        });

        /** An unlinked person is the `linked` rule's to report, so the two never report the same thing. */
        it("leaves a person pointing at nothing to the linked rule", async () => {
            const form = await createLinkedForm([{ id: "unit-a", type: "car" }], [{ name: "Dana", unitId: "" }]);

            expect(rule.validate(new RuleContext(form, form.getPagesFor(personPage)[0]))).toEqual([]);
        });
    });

    it("is evaluated once per page on the side that points", () => {
        expect(LinkedPageRule.linked(personUnitLink, personFields.unitNumber).getPageDefinition()).toBe(personPage);
        expect(LinkedPageRule.linked(personUnitLink, personFields.unitNumber).getPageDefinition()).not.toBe(unitPage);
    });
});
