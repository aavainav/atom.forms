// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import { FWizardList } from "../../src/components/wizard/wizard-list";
import { IWizardInstance, IWizardListStep } from "../../src/controllers/layout-controller";
import { citationPage } from "../fixtures/citation-form";

const first: IWizardInstance = { pageId: "page-1", steps: [], title: "Citation 1" };
const second: IWizardInstance = { pageId: "page-2", steps: [], title: "Citation 2" };
const step: IWizardListStep = { instances: [first, second], kind: "list", pageDefinition: citationPage, title: "Citation" };

type Props = Parameters<typeof FWizardList>[0];

/** The list over two entries, open throughout unless told otherwise, its handlers spied on. */
function mount(props: Partial<Props> = {}) {
    const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onRemove: vi.fn() };
    const { container } = mountElement(createElement(FWizardList, { isEditable: true, step, getRemoveDisabledReason: () => undefined, ...handlers, ...props }));
    const buttons = (text: string) => Array.from(container.querySelectorAll<HTMLButtonElement>("button")).filter(button => button.textContent?.trim() === text);

    return { buttons, container, ...handlers };
}

describe("FWizardList", () => {
    it("draws an entry a row, titled, each to edit or remove, and one to add", () => {
        const { buttons, container } = mount();

        expect(Array.from(container.querySelectorAll(".f-wizard-list__title"), title => title.textContent)).toEqual(["Citation 1", "Citation 2"]);
        expect([buttons("Edit").length, buttons("Remove").length, buttons("Add Citation").length]).toEqual([2, 2, 1]);
    });

    it("hands each click its entry", () => {
        const { buttons, onAdd, onEdit, onRemove } = mount();

        act(() => buttons("Edit")[1].click());
        act(() => buttons("Remove")[1].click());
        act(() => buttons("Add Citation")[0].click());

        expect(onEdit).toHaveBeenCalledWith(second);
        expect(onRemove).toHaveBeenCalledWith(second);
        expect(onAdd).toHaveBeenCalledOnce();
    });

    it("closes Add and an entry's Remove it is given a reason for, showing the reason", () => {
        const { buttons } = mount({ addDisabledReason: "No more of these pages can be added", getRemoveDisabledReason: instance => instance === first ? "The first page can't be removed" : undefined });
        const reason = (button: HTMLElement) => button.closest("[data-bs-toggle='tooltip']")?.getAttribute("data-bs-original-title");

        expect(buttons("Remove").map(button => button.disabled)).toEqual([true, false]);
        expect(reason(buttons("Remove")[0])).toBe("The first page can't be removed");
        expect(buttons("Add Citation")[0].disabled).toBe(true);
        expect(reason(buttons("Add Citation")[0])).toBe("No more of these pages can be added");
    });

    it("offers only viewing once the form can't be changed", () => {
        const { buttons } = mount({ isEditable: false });

        expect([buttons("View").length, buttons("Edit").length, buttons("Remove").length, buttons("Add Citation").length]).toEqual([2, 0, 0, 0]);
    });
});
