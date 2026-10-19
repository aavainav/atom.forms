// @vitest-environment jsdom
import { act, createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";

import FWizard from "../../src/components/wizard/wizard";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { FormModel } from "../../src/models/form";
import { addCitationPage, citationPage, createTestForm } from "../fixtures/citation-form";
import { createLinkedForm, personPage, unitPage } from "../fixtures/linked-form";
import { createRowsForm } from "../fixtures/rows-form";

/** The wizard over a report, each page drawn as a marker naming it; a page that doesn't repeat unless one is given. */
async function mount(form?: FormModel<any>) {
    const controllers = new ControllerManager();
    controllers.loadForm(form ?? await createRowsForm());

    // the page collection reports the tabs; there is none here, so the order is reported as the pages change
    const reportTabs = () => controllers.getNavigationController().setPageIds(controllers.getFormController().form.getPages().map(page => page.id!));
    reportTabs();
    controllers.getFormController().onChanged(reportTabs);

    const { container } = mountElement(createElement(FWizard, {
        controllers,
        renderPage: pageId => createElement("div", { className: "page-body", "data-page": pageId })
    }));

    const button = (text: string) => Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(candidate => candidate.textContent?.trim() === text);

    return {
        back: () => container.querySelector<HTMLButtonElement>("#wizard-back")!,
        button,
        container,
        controllers,
        heading: () => container.querySelector(".f-wizard__step > .f-wizard__heading")?.textContent,
        next: () => container.querySelector<HTMLButtonElement>("#wizard-next"),
        progress: () => container.querySelector(".f-wizard__progress")?.textContent,
        reason: (target: HTMLElement) => target.closest("[data-bs-toggle='tooltip']")?.getAttribute("data-bs-original-title"),
        rows: () => Array.from(container.querySelectorAll(".f-wizard-list__title"), row => row.textContent)
    };
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe("FWizard", () => {
    /** jsdom lays nothing out, so where the wizard sits is given: at 70 with the page at its top, then wherever the page has scrolled it. */
    describe("a new step", () => {
        function placeWizard(top: () => number): ReturnType<typeof vi.fn> {
            vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
                return { top: this.classList.contains("f-wizard") ? top() : 0 } as DOMRect;
            });

            const scrollTo = vi.fn();
            window.scrollTo = scrollTo as typeof window.scrollTo;
            return scrollTo;
        }

        it("brings the page back to the wizard's top when it was scrolled past it", async () => {
            let top = 70;
            const scrollTo = placeWizard(() => top);
            const { next } = await mount();

            top = -400;
            act(() => next()!.click());

            expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
        });

        it("leaves the page where it is while the wizard's top is in view", async () => {
            const scrollTo = placeWizard(() => 70);
            const { next } = await mount();

            act(() => next()!.click());

            expect(scrollTo).not.toHaveBeenCalled();
        });
    });

    describe("a page that doesn't repeat", () => {
        it("shows where the officer is: the step of how many, and what it is", async () => {
            expect((await mount()).progress()).toBe("Step 1 of 3 · Title");
        });

        it("heads the step's box with its section's title", async () => {
            expect((await mount()).heading()).toBe("Title");
        });

        it("moves on with Next and back with Back, each closed at its end", async () => {
            const { back, next, progress } = await mount();

            expect(back().disabled).toBe(true);

            act(() => next()!.click());
            act(() => next()!.click());
            expect(progress()).toBe("Step 3 of 3 · Seats");
            expect(next()!.disabled).toBe(true);

            act(() => back().click());
            expect(progress()).toBe("Step 2 of 3 · Rows");
        });

        it("draws the step's page, and shows only the step's section on it", async () => {
            const { container, controllers } = await mount();
            const [step] = controllers.getLayoutController().getSteps();

            expect(step.kind).toBe("section");
            expect(container.querySelector(".page-body")!.getAttribute("data-page")).toBe(step.kind === "section" && step.pageId);
            expect(container.querySelector("style")!.textContent).toContain(`.f-section:not([data-section-id="${step.kind === "section" && step.section.id}"])`);
        });
    });

    describe("a repeating page", () => {
        it("is one step listing its entries, with no page drawn", async () => {
            const { container, heading, progress, rows } = await mount(await addCitationPage(await createTestForm()));

            expect(heading()).toBe("Citation");
            expect(progress()).toBe("Step 1 of 1 · Citation");
            expect(rows()).toEqual(["Citation 1", "Citation 2"]);
            expect(container.querySelector(".page-body")).toBeNull();
        });

        it("walks an entry's steps with Edit, Next and Done, and comes back to the list", async () => {
            const { button, container, controllers, heading, next, progress, rows } = await mount(await addCitationPage(await createTestForm()));
            const second = controllers.getFormController().form.getPages()[1].id;

            act(() => container.querySelectorAll<HTMLButtonElement>(".f-wizard-list__row")[1].querySelector("button")!.click());
            expect([heading(), progress()]).toEqual(["Violator", "Step 1 of 1 · Citation 2 · 1 of 2"]);
            expect(container.querySelector(".page-body")!.getAttribute("data-page")).toBe(second);

            act(() => next()!.click());
            expect(heading()).toBe("Charge");
            expect(next()).toBeNull();

            act(() => button("Done")!.click());
            expect(rows()).toEqual(["Citation 1", "Citation 2"]);
        });

        it("goes back to the list from an entry's first step", async () => {
            const { back, container, controllers, rows } = await mount(await createTestForm());

            act(() => container.querySelector<HTMLButtonElement>(".f-wizard-list__row button")!.click());
            act(() => back().click());

            expect(controllers.getLayoutController().instance).toBeUndefined();
            expect(rows()).toEqual(["Citation 1"]);
        });

        it("adds an entry and opens it", async () => {
            const { button, controllers, progress } = await mount(await createTestForm());

            await act(async () => button("Add Citation")!.click());
            await settle();

            expect(controllers.getFormController().form.getPagesFor(citationPage)).toHaveLength(2);
            expect(progress()).toBe("Step 1 of 1 · Citation 2 · 1 of 2");
        });

        it("removes an entry, closing the first's Remove and saying why", async () => {
            const { button, container, controllers, reason, rows } = await mount(await addCitationPage(await createTestForm()));
            const removes = () => Array.from(container.querySelectorAll<HTMLButtonElement>(".f-wizard-list__row .btn-outline-danger"));

            expect(removes()[0].disabled).toBe(true);
            expect(reason(removes()[0])).toBe("The first page can't be removed");

            await act(async () => removes()[1].click());
            await settle();

            expect(controllers.getFormController().form.getPagesFor(citationPage)).toHaveLength(1);
            expect(rows()).toEqual(["Citation 1"]);
            expect(button("Add Citation")).toBeDefined();
        });

        it("closes Add while the pages are locked, saying why", async () => {
            const { button, reason } = await mount((await createTestForm()).lockPageSet(citationPage));

            expect(button("Add Citation")!.disabled).toBe(true);
            expect(reason(button("Add Citation")!)).toBe("These pages are locked");
        });

        it("offers no Add or Remove once the form can't be changed, and views entries in place of editing them", async () => {
            const { button, container } = await mount((await createTestForm()).setMode("viewable"));

            expect(button("Add Citation")).toBeUndefined();
            expect(container.querySelector(".btn-outline-danger")).toBeNull();
            expect(button("View")).toBeDefined();
        });

        /** A pair is added in two updates, the partner second; the entry has to pick it up though its page is the same. */
        it("adds a pair as one entry, opening it with both pages' steps", async () => {
            const { button, progress, rows } = await mount(await createLinkedForm([{ id: "u1", type: "Car" }], [{ name: "Ann", unitId: "u1" }]));

            await act(async () => button("Add Person & Unit")!.click());
            await settle();

            expect(progress()).toBe("Step 1 of 1 · Person 2 · Unit 2 · 1 of 2");

            act(() => button("Back")!.click());
            expect(rows()).toEqual(["Person 1 · Unit 1", "Person 2 · Unit 2"]);
        });

        it("lists a pair as one entry, and removes both together", async () => {
            const { container, controllers, rows } = await mount(await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u1" }, { name: "Bo", unitId: "u2" }]));

            expect(rows()).toEqual(["Person 1 · Unit 1", "Person 2 · Unit 2"]);

            await act(async () => container.querySelectorAll<HTMLButtonElement>(".f-wizard-list__row .btn-outline-danger")[1].click());
            await settle();

            const form = controllers.getFormController().form;
            expect([form.getPagesFor(personPage).length, form.getPagesFor(unitPage).length]).toEqual([1, 1]);
            expect(rows()).toEqual(["Person 1 · Unit 1"]);
        });
    });
});
