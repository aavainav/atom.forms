import { describe, expect, it } from "vitest";

import { CloseFieldBehavior } from "../../src/behaviors/close-field-behavior";
import { BooleanFieldModel } from "../../src/models/boolean-field";
import { StringFieldModel } from "../../src/models/string-field";
import { ComparisonOperator, FieldValueCondition } from "../../src/validation/conditions/field-value-condition";
import { fakeRuleContext } from "../fixtures/rule-context";
import { chargeFields } from "../fixtures/citation-form";

/** Ticked or not, as the field the box watches. */
function gate(isTicked: boolean): BooleanFieldModel {
    return new BooleanFieldModel({ label: "Speeding related", name: "is-speeding-related", value: "" }).setValue(isTicked);
}

/** The box itself, holding the text given. */
function box(value: string): StringFieldModel {
    return new StringFieldModel({ label: "Offense description", name: "offense-description", value: "" }).setValue(value);
}

describe("CloseFieldBehavior", () => {
    const isTicked = new FieldValueCondition(chargeFields.isSpeedingRelated, ComparisonOperator.equals, true);
    const closes = new CloseFieldBehavior(chargeFields.offenseDescription, isTicked);
    const clears = new CloseFieldBehavior(chargeFields.offenseDescription, isTicked, { clearsWhenClosed: true });

    it("watches the fields its condition reads", () => {
        expect(closes.getWatchedFields()).toEqual([chargeFields.isSpeedingRelated]);
    });

    it("closes the box for the answer while its condition fails, and opens it once it holds", () => {
        const closed = closes.apply(box(""), { isAnswered: false, next: fakeRuleContext(gate(false)) });

        expect(closed.disabledReasons).toEqual(["answer"]);
        expect(closes.apply(closed, { isAnswered: false, next: fakeRuleContext(gate(true)) }).getIsEnabled()).toBe(true);
    });

    it("keeps what the box holds as it closes, unless told to clear it", () => {
        const change = { isAnswered: false, next: fakeRuleContext(gate(false)), previous: fakeRuleContext(gate(true)) };

        expect(closes.apply(box("SPEEDING"), change).getValue()).toBe("SPEEDING");
        expect(clears.apply(box("SPEEDING"), change).getValue()).toBe("");
    });

    it("clears nothing on arrival, so a loaded record keeps its own", () => {
        const arrived = clears.apply(box("SPEEDING"), { isAnswered: false, next: fakeRuleContext(gate(false)) });

        expect(arrived.getValue()).toBe("SPEEDING");
        expect(arrived.getIsEnabled()).toBe(false);
    });

    it("clears nothing for a box that was closed already", () => {
        const change = { isAnswered: false, next: fakeRuleContext(gate(false)), previous: fakeRuleContext(gate(false)) };

        expect(clears.apply(box("SPEEDING"), change).getValue()).toBe("SPEEDING");
    });

    it("hands back the same box when nothing changes", () => {
        const open = box("SPEEDING");

        expect(clears.apply(open, { isAnswered: false, next: fakeRuleContext(gate(true)), previous: fakeRuleContext(gate(true)) })).toBe(open);
    });

    it("leaves the box's other reasons alone", () => {
        const locked = box("").setDisabled("host", true);

        expect(closes.apply(locked, { isAnswered: false, next: fakeRuleContext(gate(true)) }).disabledReasons).toEqual(["host"]);
    });
});
