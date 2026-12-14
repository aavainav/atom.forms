// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import { dateMask, zipCodeMask } from "../../src/components/field-input/input-mask";
import FTextField from "../../src/components/fields/text-field";
import { StringFieldModel } from "../../src/models/string-field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

/** Types into an input the way a user would; React ignores a value set straight on the element. */
function type(input: HTMLInputElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

describe("FTextField", () => {
    type Props = Parameters<typeof FTextField>[0];
    const field = new StringFieldModel({ label: "First Name", name: "firstName", value: "" });
    const render = (props: Partial<Props> = {}): string => renderToStaticMarkup(createElement(FTextField, { field, onChange: () => {}, ...props }));

    it("shows the field's own label by default", () => {
        expect(render()).toContain("First Name");
    });

    it("shows a given label instead of the field's own", () => {
        const markup = render({ label: "Given Name" });

        expect(markup).toContain("Given Name");
        expect(markup).not.toContain("First Name");
    });

    it("shows no label when told not to", () => {
        expect(render({ showLabel: false })).not.toContain("<label");
    });

    it("draws its label in the weight and colour it is given", () => {
        const markup = render({ labelFontWeight: "bold", labelTextColor: "white" });

        expect(markup).toContain("fw-bold");
        expect(markup).toContain("f-field-control__label--white");
    });

    it("draws its label in the size it is given", () => {
        expect(render({ labelFontSize: "5" })).toContain("f-field-control__label--size-5");
        expect(render()).not.toContain("f-field-control__label--size-");
    });

    it("fills its box with the colour it is given", () => {
        expect(render({ background: "white" })).toContain("f-field-control--white");
    });

    it("closes the box when its field is closed, whatever the reason", () => {
        expect(render({ field: field.setDisabled("answer", true) })).toContain("disabled=\"\"");
        expect(render()).not.toContain("disabled=\"\"");
    });

    /** The input itself is always borderless, so it is the box around it that is checked. */
    it("hides the box's border when told to", () => {
        expect(render({ border: "hidden" })).toContain("f-field-control position-relative border-0");
        expect(render()).not.toContain("f-field-control position-relative border-0");
    });

    it("applies the input's own padding and margin", () => {
        const markup = render({ inputMargin: { start: 40 }, inputPadding: 0 });

        expect(markup).toContain("margin-inline-start:40px");
        expect(markup).toContain("padding-inline-start:0");
    });

    it("draws its value in the size it is given", () => {
        expect(render({ fontSize: "4" })).toContain("f-field-input--size-4");
        expect(render()).not.toContain("f-field-input--size-");
    });

    it("sits its value where it is told to", () => {
        expect(render()).toContain("text-start");
        expect(render({ textAlignment: "center" })).toContain("text-center");
    });

    it("is identified by the field's own id", () => {
        expect(render()).toContain(`id="${field.id}"`);
        expect(render()).toContain(`for="${field.id}"`);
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

    it("shows the field's current value", () => {
        expect(render({ field: field.setValue("Dana") })).toContain('value="Dana"');
    });

    /** The field keeps its case; the box follows it as it is typed. */
    it("forwards a change in capitals for a field kept in capitals", () => {
        const onChange = vi.fn();
        const capitals = new StringFieldModel({ label: "First Name", name: "firstName", textCase: "uppercase", value: "" });
        const { container } = mount(createElement(FTextField, { field: capitals, onChange }));
        type(container.querySelector("input")!, "Dana");

        expect(onChange).toHaveBeenCalledWith("DANA");
    });

    it("forwards a change as typed for a field that keeps its case", () => {
        const onChange = vi.fn();
        const { container } = mount(createElement(FTextField, { field, onChange }));
        type(container.querySelector("input")!, "Dana");

        expect(onChange).toHaveBeenCalledWith("Dana");
    });

    describe("a mask", () => {
        it("fills the mask's shape as it is typed, and hands back what the box shows", () => {
            const onChange = vi.fn();
            const { container } = mount(createElement(FTextField, { field, mask: dateMask("MM/dd/yyyy"), onChange }));
            const input = container.querySelector("input")!;
            type(input, "10062026");

            expect(input.value).toBe("10/06/2026");
            expect(onChange).toHaveBeenLastCalledWith("10/06/2026");
        });

        it("offers a numeric keypad and stops at the mask's length", () => {
            const markup = render({ mask: zipCodeMask });

            expect(markup).toContain("inputMode=\"numeric\"");
            expect(markup).toContain("maxLength=\"10\"");
        });

        it("leaves a box with no mask as free text", () => {
            expect(render()).not.toContain("inputMode");
        });
    });

    /** Said under the box in the wizard layout, where the theme draws it. */
    it("says its field's issue under the box", () => {
        const markup = render({ field: field.setIssue({ message: "Required", severity: RuleIssueSeverity.error }) });

        expect(markup).toContain('<div class="f-field-control__message f-field-control__message--error">Required</div>');
        expect(render()).not.toContain("f-field-control__message");
    });

    it("shows its label in the one layout it is given", () => {
        expect(render({ labelLayout: "wizard" })).toContain('<div class="f-show-in f-show-in--wizard"><label');
    });

    it("says its field's hints under the box", () => {
        expect(render({ field: field.setHints(["Required"]) })).toContain('<li class="f-field-control__hint">Required</li>');
    });

    it("says no hints while its field is closed", () => {
        expect(render({ field: field.setHints(["Required"]).setDisabled("form", true) })).not.toContain("f-field-control__hint");
    });

    it("shows a placeholder in the empty box, and none while its field is closed", () => {
        expect(render({ placeholder: "HHMM" })).toContain("placeholder=\"HHMM\"");
        expect(render({ field: field.setDisabled("mode", true), placeholder: "HHMM" })).not.toContain("placeholder=");
    });

    it("puts its margin around the box, outside its border", () => {
        const { container } = mount(createElement(FTextField, { field, margin: { top: 4 }, onChange: () => {} }));

        expect(container.querySelector<HTMLElement>(".f-field-control")!.style.marginTop).toBe("4px");
    });

    describe("blacked out", () => {
        const blackedOut = field.setValue("Dana").setRedacted(true);

        it("draws a bar in place of the input, under its label", () => {
            const markup = render({ field: blackedOut });

            expect(markup).toContain("First Name");
            expect(markup).toContain('class="f-field-control__redaction"');
            expect(markup).not.toContain("<input");
        });

        /** Drawn the same as an empty box, so nothing of the value reaches the page. */
        it("leaves no trace of its value", () => {
            expect(render({ field: blackedOut })).not.toContain("Dana");
            expect(render({ field: blackedOut })).toBe(render({ field: field.setRedacted(true) }));
        });

        it("says nothing of its issue or its hints", () => {
            const checked = blackedOut.setIssue({ message: "Required", severity: RuleIssueSeverity.error }).setHints(["Required"]);

            expect(render({ field: checked })).toBe(render({ field: blackedOut }));
        });

        it("puts the bar where its value would sit", () => {
            const markup = render({ field: blackedOut, inputMargin: { start: 40 }, inputPadding: 0 });

            expect(markup).toContain("margin-inline-start:40px");
            expect(markup).toContain("padding-inline-start:0");
        });
    });
});
