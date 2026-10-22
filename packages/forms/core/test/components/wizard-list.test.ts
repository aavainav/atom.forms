// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import { FWizardList } from "../../src/components/wizard/wizard-list";
import { IWizardInstance, IWizardListStep } from "../../src/controllers/layout-controller";
import { citationPage } from "../fixtures/citation-form";

const first: IWizardInstance = { pageId: "page-1", steps: [], summary: "4-5-10 - Speeding", title: "Citation 1" };
const second: IWizardInstance = { pageId: "page-2", steps: [], title: "Citation 2" };
const step: IWizardListStep = { instances: [first, second], kind: "list", pageDefinition: citationPage, title: "Citation" };

type Props = Parameters<typeof FWizardList>[0];

/** The list over two entries, open throughout unless told otherwise, each holding one answer; its handlers spied on. */
function mount(props: Partial<Props> = {}) {
    const handlers = { onAdd: vi.fn(), onEdit: vi.fn(), onRemove: vi.fn() };
    const getAnswers = vi.fn(() => [{ label: "Statute", value: "4-5-10" }]);
    const mounted = mountElement(createElement(FWizardList, { isEditable: true, step, getAnswers, getRemoveDisabledReason: () => undefined, ...handlers, ...props }));
    const { container } = mounted;

    const buttons = (text: string) => Array.from(container.querySelectorAll<HTMLButtonElement>("button")).filter(button => button.textContent?.trim() === text);
    const entries = () => Array.from(container.querySelectorAll(".f-accordion"), entry => ({
        answers: Array.from(entry.querySelectorAll("dt"), term => `${term.textContent}: ${term.nextElementSibling!.textContent}`),
        heading: entry.querySelector(".f-accordion__heading")!.textContent,
        isOpen: entry.querySelector(".f-accordion__toggle")!.getAttribute("aria-expanded") === "true",
        toggle: entry.querySelector<HTMLButtonElement>(".f-accordion__toggle")!
    }));
    /** Draws the list again from nothing, as leaving its step and coming back does. */
    const remount = () => {
        mounted.unmount();
        return mount(props);
    };

    return { buttons, container, entries, getAnswers, remount, ...handlers };
}

describe("FWizardList", () => {
    it("heads each entry by what it holds, or by the list's name until it holds anything, each to edit or remove, and one to add", () => {
        const { buttons, entries } = mount();

        expect(entries().map(entry => entry.heading)).toEqual(["4-5-10 - Speeding", "Citation"]);
        expect([buttons("Edit").length, buttons("Remove").length, buttons("Add Citation").length]).toEqual([2, 2, 1]);
    });

    it("starts every entry closed, and opens one to show what it holds without going into it", () => {
        const { entries, getAnswers, onEdit } = mount();

        expect(entries().map(entry => entry.isOpen)).toEqual([false, false]);
        expect(getAnswers).not.toHaveBeenCalled();

        act(() => entries()[0].toggle.click());

        expect(entries().map(entry => entry.isOpen)).toEqual([true, false]);
        expect(entries()[0].answers).toEqual(["Statute: 4-5-10"]);
        expect(getAnswers).toHaveBeenCalledWith(first.steps);
        expect(onEdit).not.toHaveBeenCalled();
    });

    it("closes an open entry again", () => {
        const { entries } = mount();

        act(() => entries()[0].toggle.click());
        act(() => entries()[0].toggle.click());

        expect(entries()[0].isOpen).toBe(false);
    });

    /** Leaving the list's step, or going into an entry, unmounts it. */
    it("draws every entry closed again when it is drawn anew", () => {
        const { entries, remount } = mount();

        act(() => entries()[1].toggle.click());

        expect(remount().entries().map(entry => entry.isOpen)).toEqual([false, false]);
    });

    it("hands each click its entry, Edit and Remove beside the toggle rather than in it", () => {
        const { buttons, entries, onAdd, onEdit, onRemove } = mount();

        act(() => buttons("Edit")[1].click());
        act(() => buttons("Remove")[1].click());
        act(() => buttons("Add Citation")[0].click());

        expect(onEdit).toHaveBeenCalledWith(second);
        expect(onRemove).toHaveBeenCalledWith(second);
        expect(onAdd).toHaveBeenCalledOnce();
        expect(entries()[1].isOpen).toBe(false);
    });

    it("closes Add and an entry's Remove it is given a reason for, showing the reason", () => {
        const { buttons } = mount({ addDisabledReason: "No more of these pages can be added", getRemoveDisabledReason: instance => instance === first ? "The first page can't be removed" : undefined });
        const reason = (button: HTMLElement) => button.closest("[data-bs-toggle='tooltip']")?.getAttribute("data-bs-original-title");

        expect(buttons("Remove").map(button => button.disabled)).toEqual([true, false]);
        expect(reason(buttons("Remove")[0])).toBe("The first page can't be removed");
        expect(buttons("Add Citation")[0].disabled).toBe(true);
        expect(reason(buttons("Add Citation")[0])).toBe("No more of these pages can be added");
    });

    /** Opening an entry shows everything it holds, so a report that can't be changed needs nothing more. */
    it("offers only opening the entries once the form can't be changed", () => {
        const { buttons, entries } = mount({ isEditable: false });

        expect([buttons("View").length, buttons("Edit").length, buttons("Remove").length, buttons("Add Citation").length]).toEqual([0, 0, 0, 0]);
        expect(entries()).toHaveLength(2);
    });
});
