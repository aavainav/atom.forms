import { describe, expect, it } from "vitest";

import { ClearFieldBehavior } from "../../src/behaviors/clear-field-behavior";
import { OptionFieldModel } from "../../src/models/option-field";
import { fakeRuleContext } from "../fixtures/rule-context";
import { chargeFields } from "../fixtures/citation-form";

/** The box, holding the code given. */
function box(value: string): OptionFieldModel {
    return new OptionFieldModel({ label: "Offense code", name: "offense-code", value: "" }).setValue({ value, description: value });
}

describe("ClearFieldBehavior", () => {
    const clears = new ClearFieldBehavior(chargeFields.offenseCode, chargeFields.offenseDescription);
    // the behavior is only run once what it watches changed, so the context's fields say nothing to it
    const context = fakeRuleContext(undefined);

    it("watches the one field given", () => {
        expect(clears.getWatchedFields()).toEqual([chargeFields.offenseDescription]);
    });

    it("empties the box when what it watches changes", () => {
        expect(clears.apply(box("A"), { isAnswered: false, next: context, previous: context }).getIsEmpty()).toBe(true);
    });

    it("keeps what the box holds on arrival, so a loaded record keeps its own", () => {
        const held = box("A");

        expect(clears.apply(held, { isAnswered: false, next: context })).toBe(held);
    });

    it("keeps what the same edit gave the box, as a drop writes both", () => {
        const held = box("A");

        expect(clears.apply(held, { isAnswered: true, next: context, previous: context })).toBe(held);
    });

    it("hands back the same box when it is empty already", () => {
        const empty = box("");

        expect(clears.apply(empty, { isAnswered: false, next: context, previous: context })).toBe(empty);
    });
});
