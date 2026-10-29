// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import FListGroupCheckbox from "../../src/components/list-group-checkbox/list-group-checkbox";

type Props = Parameters<typeof FListGroupCheckbox>[0];

function mount(props: Props): HTMLElement {
    const { container } = mountElement(createElement(FListGroupCheckbox, props));

    return container;
}

describe("FListGroupCheckbox", () => {
    it("is a list group row with a checkbox and its label", () => {
        const container = mount({ label: "Speeding" });

        expect(container.querySelector("a.list-group-item")).not.toBeNull();
        expect(container.querySelector("input[type=checkbox]")).not.toBeNull();
        expect(container.textContent).toContain("Speeding");
    });

    it("shows its children in place of the label", () => {
        const container = mount({ children: createElement("b", undefined, "Custom"), label: "Ignored" });

        expect(container.querySelector("b")!.textContent).toBe("Custom");
        expect(container.textContent).not.toContain("Ignored");
    });

    it("carries the id it is given on the row", () => {
        expect(mount({ id: "code-1" }).querySelector("a.list-group-item")!.id).toBe("code-1");
    });

    /** Otherwise the label names nothing, and the browser cannot tell assistive technology what the box is. */
    it("ties its label to its box, children and all", () => {
        const container = mount({ children: createElement("b", undefined, "Speeding"), id: "code-1" });
        const input = container.querySelector("input")!;

        expect(input.id).not.toBe("");
        expect(input.id).not.toBe("code-1");
        expect(container.querySelector("label")!.htmlFor).toBe(input.id);
    });

    it("shows whether it is checked", () => {
        expect(mount({ checked: true }).querySelector("input")!.checked).toBe(true);
        expect(mount({}).querySelector("input")!.checked).toBe(false);
    });

    it("shows the indeterminate state", () => {
        expect(mount({ indeterminate: true }).querySelector("input")!.indeterminate).toBe(true);
    });

    describe("toggling", () => {
        it("is toggled by a click anywhere on the row, without following the link", () => {
            const onChange = vi.fn();
            const container = mount({ checked: false, label: "Speeding", onChange });
            const event = new MouseEvent("click", { bubbles: true, cancelable: true });

            act(() => { container.querySelector("a")!.dispatchEvent(event); });

            expect(onChange).toHaveBeenCalledWith(true);
            expect(event.defaultPrevented).toBe(true);
        });

        it("says it has been toggled off when it was checked", () => {
            const onChange = vi.fn();
            const container = mount({ checked: true, onChange });

            act(() => container.querySelector("a")!.click());

            expect(onChange).toHaveBeenCalledWith(false);
        });

        /** The row stays out of it: a second toggle would undo the first, and cancelling the click would put the tick back. */
        it("is toggled once by a click on the box itself, the click left to tick it", () => {
            const onChange = vi.fn();
            const container = mount({ checked: false, onChange });
            const event = new MouseEvent("click", { bubbles: true, cancelable: true });

            act(() => { container.querySelector("input")!.dispatchEvent(event); });

            expect(onChange.mock.calls).toEqual([[true]]);
            expect(event.defaultPrevented).toBe(false);
        });
    });

    describe("while disabled", () => {
        it("cannot be toggled from the row, and looks it", () => {
            const onChange = vi.fn();
            const container = mount({ disabled: true, onChange });

            act(() => container.querySelector("a")!.click());

            expect(onChange).not.toHaveBeenCalled();
            expect(container.querySelector("a")!.classList.contains("disabled")).toBe(true);
        });

        it("cannot be toggled from the box either, which sits on top of the row", () => {
            const onChange = vi.fn();
            const container = mount({ disabled: true, onChange });

            act(() => container.querySelector("input")!.click());

            expect(container.querySelector("input")!.disabled).toBe(true);
            expect(onChange).not.toHaveBeenCalled();
        });
    });
});
