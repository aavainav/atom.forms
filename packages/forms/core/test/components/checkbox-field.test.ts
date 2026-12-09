// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import FCheckboxField from "../../src/components/fields/checkbox-field";
import { BooleanFieldModel } from "../../src/models/boolean-field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

describe("FCheckboxField", () => {
    type Props = Parameters<typeof FCheckboxField>[0];
    // the model's own initializer resets whatever value the constructor is given, so the answer is set afterwards
    const field = new BooleanFieldModel({ label: "Void", name: "void", value: false });
    const render = (props: Partial<Props> = {}): string => renderToStaticMarkup(createElement(FCheckboxField, { field, onChange: () => {}, ...props }));

    it("shows the field's own label by default", () => {
        expect(render()).toContain("Void");
    });

    it("shows a label it is given in place of the field's", () => {
        expect(render({ label: "Voided" })).toContain("Voided");
    });

    it("draws its label in the weight, colour and place it is given", () => {
        const markup = render({ labelFontWeight: "bold", labelPlacement: "start", labelTextColor: "white" });

        expect(markup).toContain("fw-bold");
        expect(markup).toContain("f-field-checkbox__label--white");
        expect(markup).toContain("f-field-checkbox--label-start");
    });

    it("draws its label in the size it is given", () => {
        expect(render({ labelFontSize: "5" })).toContain("f-field-checkbox__label--size-5");
        expect(render()).not.toContain("f-field-checkbox__label--size-");
    });

    it("shows whether the field is ticked", () => {
        expect(render({ field: field.setValue(true) })).toContain("checked=\"\"");
        expect(render()).not.toContain("checked=\"\"");
    });

    it("draws a checkbox by default, and a radio button when told to", () => {
        expect(render()).toContain("type=\"checkbox\"");
        expect(render({ type: "radio" })).toContain("type=\"radio\"");
    });

    it("reflects the field's enabled and error state", () => {
        const markup = render({ field: field.setDisabled("form", true).setIssue({ message: "Required", severity: RuleIssueSeverity.error }) });

        expect(markup).toContain("disabled=\"\"");
        expect(markup).toContain("is-invalid");
    });

    it("marks a field with only a warning on it as a warning, not an error", () => {
        const markup = render({ field: field.setIssue({ message: "Check this", severity: RuleIssueSeverity.warning }) });

        expect(markup).toContain("is-warning");
        expect(markup).not.toContain("is-invalid");
    });

    it("hands back the new answer when it is clicked", () => {
        const onChange = vi.fn();
        const { container } = mount(createElement(FCheckboxField, { field, onChange }));
        act(() => container.querySelector("input")!.click());

        expect(onChange).toHaveBeenCalledWith(true);
    });

    /** Said under the box in the wizard layout, where the theme draws it. */
    it("says its field's issue under the box", () => {
        const markup = render({ field: field.setIssue({ message: "Required", severity: RuleIssueSeverity.error }) });

        expect(markup).toContain('<div class="f-field-checkbox__message f-field-checkbox__message--error">Required</div>');
        expect(render()).not.toContain("f-field-checkbox__message");
    });

    it("says its field's hints under the box", () => {
        expect(render({ field: field.setHints(["Required"]) })).toContain('<li class="f-field-checkbox__hint">Required</li>');
    });

    it("says no hints while its field is closed", () => {
        expect(render({ field: field.setHints(["Required"]).setDisabled("form", true) })).not.toContain("f-field-checkbox__hint");
    });

    it("puts its margin around the box and its label", () => {
        const { container } = mount(createElement(FCheckboxField, { field, margin: { top: 4 }, onChange: () => {} }));

        expect(container.querySelector<HTMLElement>(".f-field-checkbox")!.style.marginTop).toBe("4px");
    });
});
