import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount, settle } from "@common/testing";
import { IOptionValue, NumberFieldModel, OptionFieldModel, StringFieldModel } from "@forms/core";

import { NumberBox, SelectBox, TextBox, YesNoBox } from "../../src/components/fields";
import { type } from "../fixtures/section";

const yes: IOptionValue = { value: "Y", description: "YES" };
const no: IOptionValue = { value: "N", description: "NO" };
const load = async (): Promise<Array<IOptionValue>> => [yes, no];

const text = () => new StringFieldModel({ label: "Last name", name: "last-name", value: "" });
const number = () => new NumberFieldModel({ label: "Speed", name: "speed", value: 0 });
const option = () => new OptionFieldModel({ label: "Accident", name: "accident", value: { value: "", description: "" } });

/** The element drawn for a field, found by the field's id. */
function boxOf<TElement extends HTMLElement>(id: string | undefined): TElement {
    return document.getElementById(id!) as TElement;
}

/** Types into a box and leaves it, as an officer does. */
function enter(box: HTMLInputElement, value: string): void {
    type(box, value);
    act(() => box.dispatchEvent(new FocusEvent("blur")));
}

/** Opens a coded box's menu and picks the option with the code given. */
async function pick(box: HTMLButtonElement, code: string): Promise<void> {
    act(() => box.click());
    await settle();

    const items = Array.from(box.closest(".f-field-select")!.querySelectorAll<HTMLElement>(".f-field-select__dropdown-item"));
    act(() => items.find(item => item.textContent?.startsWith(`${code} - `))!.click());
}

describe("TextBox", () => {
    it("is labelled with its field's label unless given one, and hands back what is typed", () => {
        const field = text();
        const onChange = vi.fn();
        const { container } = mount(createElement(TextBox, { field, onChange }));

        enter(boxOf<HTMLInputElement>(field.id), "Smith");

        expect(container.textContent).toContain("Last name");
        expect(onChange).toHaveBeenLastCalledWith("Smith");
    });

    it("is closed while its field is", () => {
        const field = text().setIsEnabled(false);
        mount(createElement(TextBox, { field, label: "Surname", onChange: vi.fn() }));

        expect(boxOf<HTMLInputElement>(field.id).disabled).toBe(true);
    });
});

describe("NumberBox", () => {
    it("hands back a number, and nothing for a box that is cleared", () => {
        const field = number();
        const onChange = vi.fn();
        mount(createElement(NumberBox, { field, onChange }));

        enter(boxOf<HTMLInputElement>(field.id), "42");
        expect(onChange).toHaveBeenLastCalledWith(42);

        enter(boxOf<HTMLInputElement>(field.id), "");
        expect(onChange).toHaveBeenLastCalledWith(null);
    });
});

describe("SelectBox", () => {
    it("shows the option chosen by its description, and hands back the option picked", async () => {
        const field = option().setValue(yes);
        const onChange = vi.fn();
        mount(createElement(SelectBox, { field, load, onChange }));
        const box = boxOf<HTMLButtonElement>(field.id);

        expect(box.textContent).toContain("YES");

        await pick(box, "N");

        expect(onChange).toHaveBeenCalledWith(no);
    });
});

/** The box shows the letter the form prints, while its menu spells the answer out. */
describe("YesNoBox", () => {
    it("shows the letter of the answer chosen, and hands back the answer picked", async () => {
        const field = option().setValue(yes);
        const onChange = vi.fn();
        mount(createElement(YesNoBox, { field, load, onChange }));
        const box = boxOf<HTMLButtonElement>(field.id);

        expect(box.textContent?.trim()).toBe("Y");

        await pick(box, "N");

        expect(onChange).toHaveBeenCalledWith(no);
    });
});
