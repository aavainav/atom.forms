// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";

import FTextAreaField from "../../src/components/fields/text-area-field";
import { StringFieldModel } from "../../src/models/string-field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

/** Types into a text area the way a user would; React ignores a value set straight on the element. */
function type(textArea: HTMLTextAreaElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(textArea, value);
        textArea.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

describe("FTextAreaField", () => {
    type Props = Parameters<typeof FTextAreaField>[0];
    const field = new StringFieldModel({ label: "Narrative", name: "narrative", value: "" }).setValue("Unit 1 struck unit 2.\nNo injuries.");
    const render = (props: Partial<Props> = {}): string => renderToStaticMarkup(createElement(FTextAreaField, { field, onChange: () => {}, ...props }));

    it("draws a text area holding the field's value, its lines kept", () => {
        const markup = render();

        expect(markup).toContain("<textarea");
        expect(markup).toContain("Unit 1 struck unit 2.\nNo injuries.");
    });

    it("shows the field's own label, or a given one", () => {
        expect(render()).toContain("Narrative");
        expect(render({ label: "Account" })).toContain("Account");
    });

    it("draws its label in the weight and colour it is given", () => {
        const markup = render({ labelFontWeight: "bold", labelTextColor: "white" });

        expect(markup).toContain("fw-bold");
        expect(markup).toContain("f-field-control__label--white");
    });

    it("draws its label and its text in the sizes they are given", () => {
        const markup = render({ fontSize: "4", labelFontSize: "5" });

        expect(markup).toContain("f-field-textarea--size-4");
        expect(markup).toContain("f-field-control__label--size-5");
        expect(render()).not.toContain("--size-");
    });

    /** A narrative is drawn under the form's own heading, so its label is hidden; the text area is still named. */
    it("names the text area for assistive technology when its label is hidden", () => {
        const markup = render({ showLabel: false });

        expect(markup).not.toContain("<label");
        expect(markup).toContain('aria-label="Narrative"');
    });

    it("closes the box when the field is closed", () => {
        expect(render({ field: field.setDisabled("form", true) })).toContain('disabled=""');
        expect(render()).not.toContain('disabled=""');
    });

    it("shows the issue validation found on the field", () => {
        expect(render({ field: field.setIssue({ message: "Required", severity: RuleIssueSeverity.error }) })).toContain("is-invalid");
    });

    it("says its field's hints under the box", () => {
        expect(render({ field: field.setHints(["Up to 2000 characters"]) })).toContain('<li class="f-field-control__hint">Up to 2000 characters</li>');
    });

    it("says no hints while its field is closed", () => {
        expect(render({ field: field.setHints(["Required"]).setDisabled("form", true) })).not.toContain("f-field-control__hint");
    });

    it("hands its lines and length limit to the text area", () => {
        const markup = render({ maxlength: 2000, rows: 8 });

        expect(markup).toContain('rows="8"');
        expect(markup).toContain('maxLength="2000"');
    });

    it("reports what is typed", () => {
        const onChange = vi.fn();
        const { container } = mount(createElement(FTextAreaField, { field, onChange }));

        type(container.querySelector("textarea")!, "Unit 1 struck unit 2.\n\nWitness agreed.");

        expect(onChange).toHaveBeenCalledWith("Unit 1 struck unit 2.\n\nWitness agreed.");
    });

    it("puts its margin around the box, outside its border", () => {
        const { container } = mount(createElement(FTextAreaField, { field, margin: { top: 4 }, onChange: () => {} }));

        expect(container.querySelector<HTMLElement>(".f-field-control")!.style.marginTop).toBe("4px");
    });

    describe("blacked out", () => {
        const blackedOut = field.setRedacted(true);

        it("draws an outline in place of the text area, under its label, rather than a block of ink", () => {
            const markup = render({ field: blackedOut });

            expect(markup).toContain("Narrative");
            expect(markup).toContain('class="f-field-control__redaction f-field-control__redaction--outline"');
            expect(markup).not.toContain("<textarea");
        });

        /** Drawn the same as an empty box, so nothing of the value reaches the page. */
        it("leaves no trace of its value", () => {
            expect(render({ field: blackedOut })).not.toContain("struck");
            expect(render({ field: blackedOut })).toBe(render({ field: field.setValue("").setRedacted(true) }));
        });

        it("says nothing of its issue or its hints", () => {
            const checked = blackedOut.setIssue({ message: "Required", severity: RuleIssueSeverity.error }).setHints(["Required"]);

            expect(render({ field: checked })).toBe(render({ field: blackedOut }));
        });
    });
});
