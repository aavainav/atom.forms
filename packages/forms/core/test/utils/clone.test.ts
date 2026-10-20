import { describe, expect, it } from "vitest";

import { StringFieldModel } from "../../src/models/string-field";
import { withChanges } from "../../src/utils/clone";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

/** The raw shape a `FieldModel` is constructed from. */
const spec = { label: "First name", name: "first-name", value: "" };

describe("withChanges", () => {
    it("returns a new instance and leaves the original alone", () => {
        const field = new StringFieldModel(spec);

        const changed = withChanges(field, { value: "Dana" });

        expect(changed).not.toBe(field);
        expect(changed.getValue()).toBe("Dana");
        expect(field.getValue()).toBe("");
    });

    it("keeps the original's prototype, so the clone is still its own type", () => {
        expect(withChanges(new StringFieldModel(spec), { value: "Dana" })).toBeInstanceOf(StringFieldModel);
    });

    it("carries across every property the change does not name", () => {
        const field = new StringFieldModel(spec).setIssue({ message: "Required", severity: RuleIssueSeverity.error });

        const changed = withChanges(field, { value: "Dana" });

        expect(changed.label).toBe("First name");
        expect(changed.name).toBe("first-name");
        expect(changed.getIssueSeverity()).toBe(RuleIssueSeverity.error);
    });

    /** A field's uuid is its DOM id, so it survives an edit. */
    it("preserves the instance's id", () => {
        const field = new StringFieldModel(spec);

        expect(withChanges(field, { value: "Dana" }).id).toBe(field.id);
    });

    it("does nothing when a setter's result is discarded", () => {
        const field = new StringFieldModel(spec);

        field.setValue("Dana");

        expect(field.getValue()).toBe("");
    });
});
