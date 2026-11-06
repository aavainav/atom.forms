// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import FFieldCheckbox, { FCheckboxLabelPlacement } from "../../src/components/field-checkbox/field-checkbox";
import { dictationEvent, IDictationEventDetail } from "../../src/controllers/dictation-controller";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

type Props = Parameters<typeof FFieldCheckbox>[0];

/** Where a label is placed, and whether it then comes before the box. */
interface IPlacement {
    readonly labelPlacement: FCheckboxLabelPlacement;
    readonly leads: boolean;
}

/** Sends a box what was spoken, as the dictation controller would; undefined when nothing answered. */
async function send(element: Element, text?: string): Promise<boolean | undefined> {
    let answer: Promise<boolean> | undefined;
    const detail: IDictationEventDetail = { text, respond: isAccepted => { answer = isAccepted; } };
    act(() => { element.dispatchEvent(new CustomEvent(dictationEvent, { detail })); });

    let result: boolean | undefined;
    await act(async () => { result = await answer; });

    return result;
}

const render = (props: Props = {}): string => renderToStaticMarkup(createElement(FFieldCheckbox, props));

function mount(props: Props): HTMLElement {
    const { container } = mountElement(createElement(FFieldCheckbox, props));

    return container;
}

describe("FFieldCheckbox", () => {
    it("is an unchecked checkbox by default", () => {
        const markup = render({ id: "agree" });

        expect(markup).toContain('type="checkbox"');
        expect(markup).not.toContain("checked");
        expect(markup).toContain("form-check-input");
    });

    it("can be checked, and can be a radio or a switch", () => {
        expect(render({ checked: true })).toContain("checked");
        expect(render({ type: "radio" })).toContain('type="radio"');
        expect(render({ switch: true })).toContain("form-switch");
        expect(render()).not.toContain("form-switch");
    });

    it("can be disabled, and is marked by the worst issue on its field", () => {
        expect(render({ disabled: true })).toContain("disabled");
        expect(render({ issueSeverity: RuleIssueSeverity.error })).toContain("is-invalid");
        expect(render({ issueSeverity: RuleIssueSeverity.warning })).toContain("is-warning");
        expect(render()).not.toMatch(/is-invalid|is-warning/);
    });

    it("announces an error as invalid, and a warning or no issue not", () => {
        expect(render({ issueSeverity: RuleIssueSeverity.error })).toContain('aria-invalid="true"');
        expect(render({ issueSeverity: RuleIssueSeverity.warning })).not.toContain("aria-invalid");
        expect(render()).not.toContain("aria-invalid");
    });

    it("is identified as the control of its field by the id it is given", () => {
        expect(render({ id: "agree" })).toContain('data-field-id="agree"');
        expect(render({ id: "agree" })).toContain('id="agree"');
    });

    describe("the label", () => {
        it("shows the label it is given beside the box, linked to it, in capitals", () => {
            const markup = render({ id: "agree", label: "Agree" });

            expect(markup).toContain('for="agree"');
            expect(markup).toContain("f-field-checkbox__label form-check-label text-uppercase");
            expect(markup).toContain(">Agree<");
        });

        it("keeps the label's own case when told to", () => {
            expect(render({ label: "Agree", labelTextCase: "none" })).not.toContain("text-uppercase");
        });

        it("shows its children in place of the label", () => {
            const markup = renderToStaticMarkup(createElement(FFieldCheckbox, { label: "Ignored" }, createElement("b", undefined, "Custom")));

            expect(markup).toContain("<b>Custom</b>");
            expect(markup).not.toContain("Ignored");
        });

        it("draws no label, and closes up the gap where it would be, when there is none", () => {
            const markup = render({ id: "agree" });

            expect(markup).not.toContain("<label");
            expect(markup).toContain("ms-0");
            expect(markup).toContain("padding-inline-start:0");
        });

        it("takes a margin and a padding of its own", () => {
            const markup = render({ label: "Agree", labelMargin: { top: 2 }, labelPadding: { bottom: 3 } });

            expect(markup).toContain("margin-top:2px");
            expect(markup).toContain("padding-bottom:3px");
        });

        it("can be bold", () => {
            expect(render({ label: "Agree", labelFontWeight: "bold" })).toContain("fw-bold");
            expect(render({ label: "Agree" })).not.toContain("fw-bold");
        });

        it("keeps its own font size, unless given one", () => {
            expect(render({ label: "Agree" })).not.toContain("f-field-checkbox__label--size-");
            expect(render({ label: "Agree", labelFontSize: "4" })).toContain("f-field-checkbox__label--size-4");
        });

        /** A box on a black band takes white. */
        it("is drawn in the colour it is given, and the page's otherwise", () => {
            expect(render({ label: "Agree", labelTextColor: "white" })).toContain("f-field-checkbox__label--white");
            expect(render({ label: "Agree" })).not.toContain("f-field-checkbox__label--");
        });

        it("follows the box by default, in bootstrap's own layout", () => {
            const container = mount({ id: "agree", label: "Agree" });

            expect(container.querySelector("input")!.nextElementSibling!.tagName).toBe("LABEL");
            expect(container.innerHTML).not.toContain("f-field-checkbox--label-");
        });

        it("leads the box when placed at its start or top, and follows it at its bottom", () => {
            const placements: ReadonlyArray<IPlacement> = [{ labelPlacement: "start", leads: true }, { labelPlacement: "top", leads: true }, { labelPlacement: "bottom", leads: false }];

            for (const { labelPlacement, leads } of placements) {
                const container = mount({ id: "agree", label: "Agree", labelPlacement });
                const input = container.querySelector("input")!;

                expect((leads ? input.previousElementSibling : input.nextElementSibling)!.tagName, labelPlacement).toBe("LABEL");
                expect(container.firstElementChild!.classList.contains(`f-field-checkbox--label-${labelPlacement}`), labelPlacement).toBe(true);
            }
        });
    });

    it("takes a margin and a padding for the whole control", () => {
        const markup = render({ label: "Agree", margin: { bottom: 8 }, padding: { top: 5 } });

        expect(markup).toContain("margin-bottom:8px");
        expect(markup).toContain("padding-top:5px");
    });

    describe("toggling", () => {
        it("says what it has been toggled to", () => {
            const onChange = vi.fn();
            const container = mount({ checked: false, onChange });

            act(() => container.querySelector("input")!.click());

            expect(onChange).toHaveBeenCalledWith(true);
        });

        it("says it has been toggled off when it was checked", () => {
            const onChange = vi.fn();
            const container = mount({ checked: true, onChange });

            act(() => container.querySelector("input")!.click());

            expect(onChange).toHaveBeenCalledWith(false);
        });

        it("cannot be toggled while disabled", () => {
            const onChange = vi.fn();
            const container = mount({ disabled: true, onChange });

            act(() => container.querySelector("input")!.click());

            expect(onChange).not.toHaveBeenCalled();
        });

        it("can be toggled with nobody listening", () => {
            const container = mount({});

            expect(() => act(() => container.querySelector("input")!.click())).not.toThrow();
        });
    });

    it("shows the indeterminate state, which is a property and not an attribute, and follows it", () => {
        const { container, render } = mountElement(createElement(FFieldCheckbox, { indeterminate: true }));
        expect(container.querySelector("input")!.indeterminate).toBe(true);

        render(createElement(FFieldCheckbox, { indeterminate: false }));
        expect(container.querySelector("input")!.indeterminate).toBe(false);
    });

    describe("dictation", () => {
        const mountBox = (props: Props) => mountElement(createElement(FFieldCheckbox, props)).container.querySelector("input")!;

        it("is ticked by its name alone, or by a yes word", async () => {
            const onChange = vi.fn();

            for (const text of ["", "yes", "Check.", "on"]) {
                expect(await send(mountBox({ id: "belted", onChange }), text)).toBe(true);
                expect(onChange).toHaveBeenLastCalledWith(true);
            }
        });

        it("is unticked by a no word, or by erasing it", async () => {
            const onChange = vi.fn();

            expect(await send(mountBox({ id: "belted", checked: true, onChange }), "no")).toBe(true);
            expect(onChange).toHaveBeenLastCalledWith(false);

            expect(await send(mountBox({ id: "belted", checked: true, onChange }))).toBe(true);
            expect(onChange).toHaveBeenLastCalledWith(false);
        });

        it("refuses anything else", async () => {
            const onChange = vi.fn();

            expect(await send(mountBox({ id: "belted", onChange }), "banana")).toBe(false);
            expect(onChange).not.toHaveBeenCalled();
        });

        it("as a radio, is chosen but never unticked, as a click can only choose it", async () => {
            const onChange = vi.fn();

            expect(await send(mountBox({ id: "urban", type: "radio", onChange }), "yes")).toBe(true);
            expect(onChange).toHaveBeenLastCalledWith(true);

            expect(await send(mountBox({ id: "urban", type: "radio", onChange }), "no")).toBe(false);
            expect(await send(mountBox({ id: "urban", type: "radio", onChange }))).toBe(false);
            expect(onChange).toHaveBeenCalledOnce();
        });

        it("is marked with its field id, and takes none while disabled", async () => {
            expect(mountBox({ id: "belted" }).getAttribute("data-dictation-target")).toBe("belted");

            const disabled = mountBox({ disabled: true, id: "belted" });
            expect(disabled.hasAttribute("data-dictation-target")).toBe(false);
            expect(await send(disabled, "yes")).toBeUndefined();
        });
    });

    it("says what the check found under the box, marked by its severity, and nothing without an issue", () => {
        expect(render({ issue: { message: "Choose Yes or No", severity: RuleIssueSeverity.error }, label: "Yes" })).toContain('<div class="f-field-checkbox__message f-field-checkbox__message--error">Choose Yes or No</div>');
        expect(render({ issue: { message: "Check this", severity: RuleIssueSeverity.warning } })).toContain("f-field-checkbox__message--warning");
        expect(render()).not.toContain("f-field-checkbox__message");
    });

    /** The wizard draws them faded, so they stay put when a check finds an issue. */
    it("says what the box asks for under it, one a line, below any issue", () => {
        const hints = ["Required", "Choose at least one"];
        const list = '<ul class="f-field-checkbox__hints"><li class="f-field-checkbox__hint">Required</li><li class="f-field-checkbox__hint">Choose at least one</li></ul>';

        expect(render({ hints })).toContain(list);
        expect(render({ hints, issue: { message: "Choose Yes or No", severity: RuleIssueSeverity.error } })).toContain(`Choose Yes or No</div>${list}`);
        expect(render({ hints: [] })).not.toContain("f-field-checkbox__hints");
    });
});
