import { describe, expect, it } from "vitest";

import { BooleanFieldModel } from "../../src/models/boolean-field";
import { ExternalFieldModel } from "../../src/models/external-field";
import { NumberFieldModel } from "../../src/models/number-field";
import { OptionFieldModel } from "../../src/models/option-field";
import { StringFieldModel } from "../../src/models/string-field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

/** Every concrete field overrides `value` with its own default, so the value given here is never the one that lands. */
const spec = { label: "Field", name: "field", value: "" };

describe("StringFieldModel", () => {
    it("defaults to a blank string, which reads as empty", () => {
        expect(new StringFieldModel(spec).getValue()).toBe("");
        expect(new StringFieldModel(spec).getIsEmpty()).toBe(true);
    });

    it("is not empty once it holds text", () => {
        expect(new StringFieldModel(spec).setValue("Dana").getIsEmpty()).toBe(false);
    });

    it("resets to a blank string", () => {
        expect(new StringFieldModel(spec).setValue("Dana").setDefaultValue().getValue()).toBe("");
    });

    it("reads as typed, a list joined with commas, and as nothing when blank", () => {
        expect(new StringFieldModel(spec).setValue("Dana").describeValue()).toBe("Dana");
        expect(new StringFieldModel(spec).setValue(["Dana", "Lee"]).describeValue()).toBe("Dana, Lee");
        expect(new StringFieldModel(spec).describeValue()).toBeUndefined();
    });

    it("keeps what it is set to as given, unless kept in capitals", () => {
        expect(new StringFieldModel(spec).setValue("Dana").getValue()).toBe("Dana");
        expect(new StringFieldModel({ ...spec, textCase: "uppercase" }).setValue("Dana").getValue()).toBe("DANA");
        expect(new StringFieldModel({ ...spec, textCase: "uppercase" }).setValue(["Dana", "Lee"]).getValue()).toEqual(["DANA", "LEE"]);
    });

    /** A copy is made on every change, so the setting has to travel with it. */
    it("stays in capitals through later changes", () => {
        const field = new StringFieldModel({ ...spec, textCase: "uppercase" }).setIsEnabled(false).setValue("Dana");

        expect(field.getValue()).toBe("DANA");
    });
});

describe("NumberFieldModel", () => {
    it("defaults to null", () => {
        expect(new NumberFieldModel(spec).getValue()).toBeNull();
    });

    /** Only a blank is empty, so a real answer of zero is not taken for an unanswered field. */
    it("counts null as empty, and a real zero as an answer", () => {
        expect(new NumberFieldModel(spec).getIsEmpty()).toBe(true);
        expect(new NumberFieldModel(spec).setValue(0).getIsEmpty()).toBe(false);
        expect(new NumberFieldModel(spec).setValue(5).getIsEmpty()).toBe(false);
    });

    it("counts an empty array as empty", () => {
        expect(new NumberFieldModel(spec).setValue([]).getIsEmpty()).toBe(true);
        expect(new NumberFieldModel(spec).setValue([0]).getIsEmpty()).toBe(false);
    });

    it("resets to null", () => {
        expect(new NumberFieldModel(spec).setValue(5).setDefaultValue().getValue()).toBeNull();
    });

    it("reads as its number, a real zero included, and as nothing when blank", () => {
        expect(new NumberFieldModel(spec).setValue(5).describeValue()).toBe("5");
        expect(new NumberFieldModel(spec).setValue(0).describeValue()).toBe("0");
        expect(new NumberFieldModel(spec).setValue([1, 2]).describeValue()).toBe("1, 2");
        expect(new NumberFieldModel(spec).describeValue()).toBeUndefined();
    });
});

describe("BooleanFieldModel", () => {
    /** A checkbox uses the base `getIsEmpty`, so it is never empty when true and false reads as empty. */
    it("defaults to false, which reads as empty, and is never empty when true", () => {
        expect(new BooleanFieldModel(spec).getValue()).toBe(false);
        expect(new BooleanFieldModel(spec).getIsEmpty()).toBe(true);
        expect(new BooleanFieldModel(spec).setValue(true).getIsEmpty()).toBe(false);
    });

    it("resets to false", () => {
        expect(new BooleanFieldModel(spec).setValue(true).setDefaultValue().getValue()).toBe(false);
    });

    it("reads Yes when ticked, Yes or No for each of a row, and as nothing when not ticked", () => {
        expect(new BooleanFieldModel(spec).setValue(true).describeValue()).toBe("Yes");
        expect(new BooleanFieldModel(spec).setValue([true, false]).describeValue()).toBe("Yes, No");
        expect(new BooleanFieldModel(spec).describeValue()).toBeUndefined();
    });
});

describe("OptionFieldModel", () => {
    it("defaults to a blank value/description pair", () => {
        expect(new OptionFieldModel(spec).getValue()).toEqual({ value: "", description: "" });
    });

    /** An option field always holds a pair, so it is empty only when both halves are blank. */
    it("is empty only when both halves are blank", () => {
        expect(new OptionFieldModel(spec).getIsEmpty()).toBe(true);
        expect(new OptionFieldModel(spec).setValue({ value: "A", description: "" }).getIsEmpty()).toBe(false);
        expect(new OptionFieldModel(spec).setValue({ value: "", description: "Alpha" }).getIsEmpty()).toBe(false);
    });

    it("resets to a blank pair", () => {
        expect(new OptionFieldModel(spec).setValue({ value: "A", description: "Alpha" }).setDefaultValue().getValue())
            .toEqual({ value: "", description: "" });
    });

    it("reads as its description, its code without one, and as nothing when blank", () => {
        expect(new OptionFieldModel(spec).setValue({ value: "A", description: "Alpha" }).describeValue()).toBe("Alpha");
        expect(new OptionFieldModel(spec).setValue({ value: "A", description: "" }).describeValue()).toBe("A");
        expect(new OptionFieldModel(spec).describeValue()).toBeUndefined();
    });
});

describe("ExternalFieldModel", () => {
    const drawing = { image: "data:image/svg+xml,<svg/>", source: "<esd/>", vendor: "easy-street-draw" };

    it("defaults to nothing, which reads as empty", () => {
        expect(new ExternalFieldModel(spec).getValue()).toBeNull();
        expect(new ExternalFieldModel(spec).getIsEmpty()).toBe(true);
    });

    /** The picture is what shows and prints, so content without one is still empty. */
    it("is empty until it holds a picture", () => {
        expect(new ExternalFieldModel(spec).setValue(drawing).getIsEmpty()).toBe(false);
        expect(new ExternalFieldModel(spec).setValue({ ...drawing, image: "" }).getIsEmpty()).toBe(true);
    });

    it("resets to nothing", () => {
        expect(new ExternalFieldModel(spec).setValue(drawing).setDefaultValue().getValue()).toBeNull();
    });

    it("reads as Drawing once it holds a picture, and as nothing before", () => {
        expect(new ExternalFieldModel(spec).setValue(drawing).describeValue()).toBe("Drawing");
        expect(new ExternalFieldModel(spec).describeValue()).toBeUndefined();
    });
});

describe("field state", () => {
    it("defaults to enabled and without an issue", () => {
        const field = new StringFieldModel(spec);

        expect(field.getIsEnabled()).toBe(true);
        expect(field.getIssueSeverity()).toBeUndefined();
    });

    it("is marked with an issue, its severity read from it, and cleared again", () => {
        const warned = new StringFieldModel(spec).setIssue({ message: "Check this", severity: RuleIssueSeverity.warning });

        expect(warned.getIssueSeverity()).toBe(RuleIssueSeverity.warning);
        expect(warned.setIssue(undefined).getIssueSeverity()).toBeUndefined();
    });

    it("returns a new field from every setter", () => {
        const field = new StringFieldModel(spec);

        expect(field.setIssue({ message: "Required", severity: RuleIssueSeverity.error })).not.toBe(field);
        expect(field.setIsEnabled(false)).not.toBe(field);
        expect(field.setValue("Dana")).not.toBe(field);

        expect(field.getIssueSeverity()).toBeUndefined();
        expect(field.getIsEnabled()).toBe(true);
        expect(field.getValue()).toBe("");
    });

    it("gives every field its own id", () => {
        expect(new StringFieldModel(spec).id).not.toBe(new StringFieldModel(spec).id);
    });
});

describe("disabled reasons", () => {
    it("starts open, neither locked nor closed for the mode", () => {
        const field = new StringFieldModel(spec);

        expect(field.disabledReasons).toEqual([]);
        expect(field.getIsLocked()).toBe(false);
    });

    it("is closed for either reason, and locked only for its own", () => {
        const locked = new StringFieldModel(spec).setDisabled("locked", true);
        const forMode = new StringFieldModel(spec).setDisabled("mode", true);

        expect(locked.getIsEnabled()).toBe(false);
        expect(locked.getIsLocked()).toBe(true);
        expect(forMode.getIsEnabled()).toBe(false);
        expect(forMode.getIsLocked()).toBe(false);
    });

    it("holds both reasons at once, and stays closed until both are gone", () => {
        const both = new StringFieldModel(spec).setDisabled("locked", true).setDisabled("mode", true);

        expect(both.disabledReasons).toEqual(["locked", "mode"]);
        expect(both.setDisabled("mode", false).getIsEnabled()).toBe(false);
        expect(both.setDisabled("mode", false).setDisabled("locked", false).getIsEnabled()).toBe(true);
    });

    it("hands back the same field when the reason is already as asked", () => {
        const field = new StringFieldModel(spec);
        const locked = field.setDisabled("locked", true);

        expect(field.setDisabled("mode", false)).toBe(field);
        expect(locked.setDisabled("locked", true)).toBe(locked);
    });

    /** Every lock a form, a host or a workflow sets goes through setIsEnabled, so it is the lock and never the mode. */
    it("locks and unlocks through setIsEnabled, leaving the mode alone", () => {
        const forMode = new StringFieldModel(spec).setDisabled("mode", true);

        expect(forMode.setIsEnabled(false).disabledReasons).toEqual(["mode", "locked"]);
        expect(forMode.setIsEnabled(false).setIsEnabled(true).disabledReasons).toEqual(["mode"]);
        expect(forMode.setIsEnabled(true)).toBe(forMode);
    });
});

describe("field model construction", () => {
    /** Characterization: a concrete field's `value` initializer overwrites the constructor's value, so seed with `setValue`. */
    it("discards the value it was constructed with, falling back to the type's default", () => {
        expect(new StringFieldModel({ label: "L", name: "n", value: "abc" }).getValue()).toBe("");
        expect(new NumberFieldModel({ label: "L", name: "n", value: 42 }).getValue()).toBeNull();
        expect(new BooleanFieldModel({ label: "L", name: "n", value: true }).getValue()).toBe(false);
        expect(new OptionFieldModel({ label: "L", name: "n", value: { value: "A", description: "Alpha" } }).getValue())
            .toEqual({ value: "", description: "" });
    });

    it("keeps the name and label it was constructed with", () => {
        const field = new StringFieldModel({ label: "First name", name: "first-name", value: "abc" });

        expect(field.label).toBe("First name");
        expect(field.name).toBe("first-name");
    });

    it("takes a value through setValue", () => {
        expect(new StringFieldModel(spec).setValue("abc").getValue()).toBe("abc");
    });
});
