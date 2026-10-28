import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount, settle } from "@common/testing";
import { IOptionValue, BooleanFieldModel, NumberFieldModel, OptionFieldModel, StringFieldModel } from "@forms/core";

import { CheckBox, NumberBox, OptionBox, SelectBox, TextBox } from "../../src/components/fields";
import { type } from "../fixtures/section";

const alpha: IOptionValue = { value: "A", description: "Alpha" };
const bravo: IOptionValue = { value: "B", description: "Bravo" };
const load = async (): Promise<Array<IOptionValue>> => [alpha, bravo];

const text = () => new StringFieldModel({ label: "Last name", name: "last-name", value: "" });
const number = () => new NumberFieldModel({ label: "Speed", name: "speed", value: 0 });
const option = () => new OptionFieldModel({ label: "Color", name: "color", value: { value: "", description: "" } });
const tick = () => new BooleanFieldModel({ label: "Commercial vehicle", name: "commercial-vehicle", value: false });

/** The element drawn for a field, found by the field's id. */
function boxOf<TElement extends HTMLElement>(id: string | undefined): TElement {
    return document.getElementById(id!) as TElement;
}

/** Types into a box and leaves it, as an officer does. */
function enter(box: HTMLInputElement, value: string): void {
    type(box, value);
    act(() => box.dispatchEvent(new FocusEvent("blur")));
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
    it("shows the option chosen by its description", () => {
        const field = option().setValue(alpha);
        mount(createElement(SelectBox, { field, load, onChange: vi.fn() }));

        expect(boxOf(field.id).textContent).toContain("Alpha");
    });

    it("hands back the option picked from its list", async () => {
        const field = option();
        const onChange = vi.fn();
        mount(createElement(SelectBox, { field, load, onChange }));
        const box = boxOf<HTMLButtonElement>(field.id);

        act(() => box.click());
        await settle();
        const items = Array.from(box.closest(".f-field-select")!.querySelectorAll<HTMLElement>(".f-field-select__dropdown-item"));
        act(() => items.find(item => item.textContent?.startsWith("B - "))!.click());

        expect(onChange).toHaveBeenCalledWith(bravo);
    });
});

describe("CheckBox", () => {
    it("hands back the box ticked", () => {
        const field = tick();
        const onChange = vi.fn();
        mount(createElement(CheckBox, { field, onChange }));

        act(() => boxOf<HTMLInputElement>(field.id).click());

        expect(onChange).toHaveBeenCalledWith(true);
    });
});

/** One box of a set answering one question; clearing the rest is the section's, through its `select*`. */
describe("OptionBox", () => {
    it("is drawn as one choice of a set, and says when it is picked", () => {
        const field = tick();
        const onSelect = vi.fn();
        mount(createElement(OptionBox, { field, onSelect }));
        const box = boxOf<HTMLInputElement>(field.id);

        act(() => box.click());

        expect(box.type).toBe("radio");
        expect(onSelect).toHaveBeenCalledTimes(1);
    });
});
