import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount, settle } from "@common/testing";
import { IOptionValue, OptionFieldModel } from "@forms/core";

import { YesNoBox } from "../../src/components/fields";

const yes: IOptionValue = { value: "Y", description: "YES" };
const no: IOptionValue = { value: "N", description: "NO" };
const load = async (): Promise<Array<IOptionValue>> => [yes, no];

/** The box shows the letter the form prints, while its menu spells the answer out. */
describe("YesNoBox", () => {
    it("shows the letter of the answer chosen, and hands back the answer picked", async () => {
        const field = new OptionFieldModel({ label: "Accident", name: "accident", value: { value: "", description: "" } }).setValue(yes);
        const onChange = vi.fn();
        mount(createElement(YesNoBox, { field, load, onChange }));
        const box = document.getElementById(field.id!)!;

        expect(box.textContent?.trim()).toBe("Y");

        act(() => box.click());
        await settle();
        // the menu is drawn at the end of the document, found by the id its box names
        const menu = document.getElementById(box.getAttribute("aria-controls") ?? "")!;
        const items = Array.from(menu.querySelectorAll<HTMLElement>(".f-field-select__dropdown-item"));
        act(() => items.find(item => item.textContent?.startsWith("N - "))!.click());

        expect(onChange).toHaveBeenCalledWith(no);
    });
});
