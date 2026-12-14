// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import FNumberField from "../../src/components/fields/number-field";
import { NumberFieldModel } from "../../src/models/number-field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

/** Types into an input the way a user would; React ignores a value set straight on the element. */
function type(input: HTMLInputElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

describe("FNumberField", () => {
    type Props = Parameters<typeof FNumberField>[0];
    const field = new NumberFieldModel({ label: "Weight", name: "weight", value: null });
    const render = (props: Partial<Props> = {}): string => renderToStaticMarkup(createElement(FNumberField, { field, onChange: () => {}, ...props }));

    it("shows the field's own label by default", () => {
        expect(render()).toContain("Weight");
    });

    it("shows no label when told not to", () => {
        expect(render({ showLabel: false })).not.toContain("<label");
    });

    it("draws its label in the weight and colour it is given", () => {
        const markup = render({ labelFontWeight: "bold", labelTextColor: "white" });

        expect(markup).toContain("fw-bold");
        expect(markup).toContain("f-field-control__label--white");
    });

    it("draws its label and its value in the sizes they are given", () => {
        const markup = render({ fontSize: "4", labelFontSize: "5" });

        expect(markup).toContain("f-field-input--size-4");
        expect(markup).toContain("f-field-control__label--size-5");
        expect(render()).not.toContain("--size-");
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

    it("converts the input's text back to a number", () => {
        const onChange = vi.fn();
        const { container } = mount(createElement(FNumberField, { field, onChange }));
        type(container.querySelector("input")!, "42");

        expect(onChange).toHaveBeenCalledWith(42);
    });

    it("sets its value at the start of the box by default", () => {
        const { container } = mount(createElement(FNumberField, { field, onChange: () => {} }));

        expect(container.querySelector("input")!.classList).toContain("text-start");
    });

    it("sets its value where it is told across the box", () => {
        const { container } = mount(createElement(FNumberField, { field, textAlignment: "center", onChange: () => {} }));

        expect(container.querySelector("input")!.classList).toContain("text-center");
    });

    it("shows a blank box for an unanswered field", () => {
        expect(render()).toContain("value=\"\"");
    });

    it("hands back null when the box is cleared", () => {
        const onChange = vi.fn();
        const { container } = mount(createElement(FNumberField, { field: field.setValue(42), onChange }));
        type(container.querySelector("input")!, "");

        expect(onChange).toHaveBeenCalledWith(null);
    });

    /** Said under the box in the wizard layout, where the theme draws it. */
    it("says its field's issue under the box", () => {
        const markup = render({ field: field.setIssue({ message: "Required", severity: RuleIssueSeverity.error }) });

        expect(markup).toContain('<div class="f-field-control__message f-field-control__message--error">Required</div>');
        expect(render()).not.toContain("f-field-control__message");
    });

    it("says its field's hints under the box", () => {
        expect(render({ field: field.setHints(["Required"]) })).toContain('<li class="f-field-control__hint">Required</li>');
    });

    it("says no hints while its field is closed", () => {
        expect(render({ field: field.setHints(["Required"]).setDisabled("form", true) })).not.toContain("f-field-control__hint");
    });

    it("puts its margin around the box, outside its border", () => {
        const { container } = mount(createElement(FNumberField, { field, margin: { top: 4 }, onChange: () => {} }));

        expect(container.querySelector<HTMLElement>(".f-field-control")!.style.marginTop).toBe("4px");
    });

    describe("blacked out", () => {
        const blackedOut = field.setValue(187.5).setRedacted(true);

        it("draws a bar in place of the input, under its label", () => {
            const markup = render({ field: blackedOut });

            expect(markup).toContain("Weight");
            expect(markup).toContain('class="f-field-control__redaction"');
            expect(markup).not.toContain("<input");
        });

        /** Drawn the same as an empty box, so nothing of the value reaches the page. */
        it("leaves no trace of its value", () => {
            expect(render({ field: blackedOut })).not.toContain("187.5");
            expect(render({ field: blackedOut })).toBe(render({ field: field.setRedacted(true) }));
        });

        it("says nothing of its issue or its hints", () => {
            const checked = blackedOut.setIssue({ message: "Required", severity: RuleIssueSeverity.error }).setHints(["Required"]);

            expect(render({ field: checked })).toBe(render({ field: blackedOut }));
        });
    });
});
