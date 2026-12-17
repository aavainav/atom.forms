// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IDragAndDropController, ControllerManager } from "@forms/core";

import { ViolationSelectionList } from "../../src/components/violation-selection-list";
import { IViolation } from "../../src/models/violation";

const speeding: IViolation = { id: "speeding", code: "56-5-1520", description: "Speeding", statute: "SC 56-5-1520", category: "Moving" };
const noLicense: IViolation = { id: "no-license", code: "56-1-20", description: "Driving without a licence", category: "Licensing" };
const parking: IViolation = { id: "parking", code: "56-5-2530", description: "Parking in a fire lane", category: "Moving" };
const violations = [speeding, noLicense, parking];

interface IListOptions {
    readonly applied?: ReadonlyArray<string>;
    readonly favorites?: ReadonlyArray<string>;
    readonly maxSelected?: number;
    readonly selected?: ReadonlyArray<string>;
    readonly violations?: ReadonlyArray<IViolation>;
}

/** Mounts the list as a panel shows it, with the ticks, locks and favorites given. */
function mount(options: IListOptions = {}) {
    const onToggle = vi.fn();
    const onToggleFavorite = vi.fn();
    const { container } = mountElement(createElement(ViolationSelectionList, {
        applied: new Set(options.applied),
        controller: new ControllerManager().getController<IDragAndDropController>(IDragAndDropController),
        favorites: new Set(options.favorites),
        maxSelected: options.maxSelected ?? 10,
        selected: new Set(options.selected),
        violations: options.violations ?? violations,
        onToggle,
        onToggleFavorite
    }));

    // the row carries the violation's id; its tick box sits inside it
    const row = (id: string) => container.querySelector<HTMLElement>(`#violation-${id}`)!;

    return {
        checkbox: (id: string) => row(id).querySelector("input")!,
        container,
        onToggle,
        onToggleFavorite,
        row,
        // the rows in order, by the violation each one ticks
        rows: () => Array.from(container.querySelectorAll("#violation-list input[type=checkbox]")).map(input => input.closest("[id^='violation-']")!.id.replace("violation-", "")),
        star: (id: string) => container.querySelector<HTMLElement>(`#violation-favorite-${id}`)!
    };
}

/** Types into an input the way a user would; React ignores a value set straight on the element. */
function type(input: HTMLInputElement, value: string): void {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

    act(() => {
        setValue.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
    });
}

/** Picks a category the way a user would. */
function pick(select: HTMLSelectElement, value: string): void {
    act(() => {
        select.value = value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
}

describe("ViolationSelectionList", () => {
    it("lists every violation by its statute, or its code when it has none, with its description", () => {
        const { container, rows } = mount();

        expect(rows()).toEqual(["speeding", "no-license", "parking"]);
        expect(container.textContent).toContain("SC 56-5-1520");
        expect(container.textContent).toContain("56-1-20");
        expect(container.textContent).toContain("Driving without a licence");
    });

    describe("narrowing", () => {
        it("searches the code, the description and the statute, in any case", () => {
            const search = (term: string) => {
                const list = mount();
                type(list.container.querySelector("#violation-search")!, term);
                return list.rows();
            };

            expect(search("1-20")).toEqual(["no-license"]);
            expect(search("FIRE")).toEqual(["parking"]);
            expect(search("sc 56")).toEqual(["speeding"]);
        });

        it("says so when nothing matches", () => {
            const { container } = mount();

            type(container.querySelector("#violation-search")!, "jaywalking");

            expect(container.textContent).toContain("No violations match that search.");
            expect(container.querySelector("#violation-list")).toBeNull();
        });

        it("offers the categories, alphabetically, and narrows to the one chosen", () => {
            const { container, rows } = mount();
            const select = container.querySelector<HTMLSelectElement>("#violation-category")!;

            expect(Array.from(select.options).map(option => option.text)).toEqual(["All categories", "Licensing", "Moving"]);

            pick(select, "Moving");

            expect(rows()).toEqual(["speeding", "parking"]);
        });

        it("names each row's category only while no category narrows the list", () => {
            const { container } = mount();

            expect(container.textContent).toContain("Licensing");

            pick(container.querySelector<HTMLSelectElement>("#violation-category")!, "Moving");

            expect(container.querySelector("#violation-list")!.textContent).not.toContain("Moving");
        });

        it("offers no category filter for a list without categories", () => {
            const { container } = mount({ violations: [{ id: "speeding", code: "56-5-1520", description: "Speeding" }] });

            expect(container.querySelector("#violation-category")).toBeNull();
        });

        it("shows the first fifty matches, and says how many there are", () => {
            const many = Array.from({ length: 60 }, (_, index) => ({ id: `v${index}`, code: `C${index}`, description: `Violation ${index}` }));
            const { container, rows } = mount({ violations: many });

            expect(rows()).toHaveLength(50);
            expect(container.textContent).toContain("Showing 50 of 60");
        });
    });

    describe("favorites", () => {
        it("puts favorites first, otherwise keeping the list's order", () => {
            expect(mount({ favorites: ["parking"] }).rows()).toEqual(["parking", "speeding", "no-license"]);
        });

        it("marks a favorite with a filled star", () => {
            const { star } = mount({ favorites: ["parking"] });

            expect(star("parking").classList.contains("bi-star-fill")).toBe(true);
            expect(star("speeding").classList.contains("bi-star")).toBe(true);
            expect(star("parking").getAttribute("aria-label")).toBe("Remove from favorites");
        });

        it("says which star was clicked, without ticking the row", () => {
            const { onToggle, onToggleFavorite, star } = mount();

            act(() => star("speeding").click());

            expect(onToggleFavorite).toHaveBeenCalledWith("speeding");
            expect(onToggle).not.toHaveBeenCalled();
        });
    });

    describe("ticking", () => {
        it("says which row was ticked", () => {
            const { onToggle, row } = mount();

            act(() => row("speeding").click());

            expect(onToggle).toHaveBeenCalledWith("speeding");
        });

        it("ticks and locks a violation already on the citation", () => {
            const { checkbox, container } = mount({ applied: ["speeding"] });

            expect(checkbox("speeding").checked).toBe(true);
            expect(checkbox("speeding").disabled).toBe(true);
            expect(container.textContent).toContain("On the citation");
        });

        it("stops taking picks once the limit is reached, applied and selected together", () => {
            const { checkbox, container } = mount({ applied: ["speeding"], maxSelected: 2, selected: ["no-license"] });

            expect(container.textContent).toContain("2 violations chosen");
            expect(checkbox("parking").disabled).toBe(true);
            // a ticked row can still be unticked to make room
            expect(checkbox("no-license").disabled).toBe(false);
        });
    });
});
