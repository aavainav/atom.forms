// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { fakeMediaQueryList, mount, settle } from "@common/testing";

import FSelectField from "../../src/components/fields/select-field";
import { IOptionValue } from "../../src/models/field";
import { OptionFieldModel } from "../../src/models/option-field";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

describe("FSelectField", () => {
    type Props = Parameters<typeof FSelectField>[0];
    const alpha: IOptionValue = { value: "A", description: "Alpha" };
    const field = new OptionFieldModel({ label: "State", name: "state", value: { value: "", description: "" } });
    const load = async () => [alpha];
    const render = (props: Partial<Props> = {}): string => renderToStaticMarkup(createElement(FSelectField, { field, load, onChange: () => {}, ...props }));

    /** Opens the box's menu, drawn at the end of the document, and answers it once its options have loaded. */
    async function openMenu(props: Partial<Props> = {}): Promise<HTMLElement> {
        const { container } = mount(createElement(FSelectField, { field, load, onChange: () => {}, ...props }));
        const toggle = container.querySelector<HTMLElement>(".f-field-select__toggle")!;

        act(() => toggle.click());
        await settle();

        return document.getElementById(toggle.getAttribute("aria-controls") ?? "")!;
    }

    it("shows the field's own label by default", () => {
        expect(render()).toContain("State");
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

        expect(markup).toContain("f-field-select__value--size-4");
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

    it("shows the selected option's description by default", () => {
        expect(render({ field: field.setValue(alpha) })).toContain("Alpha");
    });

    it("shows its placeholder while nothing is chosen", () => {
        expect(render({ placeholder: "Select a make first" })).toContain("Select a make first");
    });

    it("keeps its placeholder while closed only by another answer", () => {
        const waiting = field.setDisabled("answer", true);

        expect(render({ field: waiting, placeholder: "Select a make first" })).toContain("Select a make first");
        expect(render({ field: field.setDisabled("form", true), placeholder: "Select a make first" })).not.toContain("Select a make first");
        expect(render({ field: waiting.setDisabled("mode", true), placeholder: "Select a make first" })).not.toContain("Select a make first");
    });

    it("offers a search box on a long list by default, and none when told not to", async () => {
        // more than the twenty a list shows without one
        const loadLong = async () => Array.from({ length: 25 }, (_, index) => ({ value: `${index}`, description: `Option ${index}` }));

        expect((await openMenu({ load: loadLong })).querySelector(".f-field-select__search")).not.toBeNull();
        expect((await openMenu({ load: loadLong, searchable: false })).querySelector(".f-field-select__search")).toBeNull();
        expect((await openMenu()).querySelector(".f-field-select__search")).toBeNull();
    });

    it("heads its menu on a phone with its label", async () => {
        vi.stubGlobal("matchMedia", (query: string) => fakeMediaQueryList(query, true));

        expect((await openMenu()).querySelector(".f-field-select__sheet-title")!.textContent).toBe("State");
        expect((await openMenu({ label: "Home State" })).querySelector(".f-field-select__sheet-title")!.textContent).toBe("Home State");
    });

    it("hides the box's border when told to", () => {
        expect(render({ border: "hidden" })).toContain("f-field-control position-relative border-0");
        expect(render()).not.toContain("f-field-control position-relative border-0");
    });

    it("applies the select's own margin and padding", () => {
        const markup = render({ inputMargin: { start: 40 }, inputPadding: 0 });

        expect(markup).toContain("margin-inline-start:40px");
        expect(markup).toContain("padding-inline-start:0");
    });

    it("sits its value where it is told to", () => {
        expect(render()).toContain("f-field-select__value text-start");
        expect(render({ textAlignment: "center" })).toContain("f-field-select__value text-center");
    });

    it("shows just the value when told to", () => {
        const markup = render({ field: field.setValue(alpha), format: "valueOnly" });

        expect(markup).toContain(">A<");
        expect(markup).not.toContain("Alpha<");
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
        const { container } = mount(createElement(FSelectField, { field, load, margin: { top: 4 }, onChange: () => {} }));

        expect(container.querySelector<HTMLElement>(".f-field-control")!.style.marginTop).toBe("4px");
    });

    describe("blacked out", () => {
        const blackedOut = field.setValue(alpha).setRedacted(true);

        it("draws a bar in place of the select, under its label", () => {
            const markup = render({ field: blackedOut });

            expect(markup).toContain("State");
            expect(markup).toContain('class="f-field-control__redaction"');
            expect(markup).not.toContain("f-field-select__toggle");
        });

        /** Drawn the same as an empty box, so nothing of the value reaches the page. */
        it("leaves no trace of its value", () => {
            expect(render({ field: blackedOut })).not.toContain("Alpha");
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
