// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement, settle } from "@common/testing";

import FWizard from "../../src/components/wizard/wizard";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { ILayoutController } from "../../src/controllers/layout-controller";
import { INavigationController } from "../../src/controllers/navigation-controller";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { FormModel } from "../../src/models/form";
import { addCitationPage, chargeFields, chargeSection, citationPage, createTestForm, setFieldValue, violatorFields, violatorSection, TestCitationPage } from "../fixtures/citation-form";
import { createLinkedForm, personPage, unitPage } from "../fixtures/linked-form";
import { createRowsForm, rowFields } from "../fixtures/rows-form";
import { FieldModel, TValueType } from "../../src/models/field";
import { SectionModel } from "../../src/models/section";
import { RuleCollection } from "../../src/validation/rule-collection";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";
import { RequiredFieldRule } from "../../src/validation/rules/required-field-rule";

/** The wizard over a report, each page drawn as a marker naming it; a page that doesn't repeat unless one is given. */
async function mount(form?: FormModel<any>) {
    const controllers = new ControllerManager();
    controllers.loadForm(form ?? await createRowsForm());

    // the page collection reports the tabs; there is none here, so the order is reported as the pages change
    const reportTabs = () => controllers.getController<INavigationController>(INavigationController).setPageIds(controllers.getFormController().form.getPages().map(page => page.id!));
    reportTabs();
    controllers.getFormController().onChanged(reportTabs);

    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(FWizard, {
        renderPage: pageId => createElement("div", { className: "page-body", "data-page": pageId })
    })));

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
        /** The entries the list draws, by the titles their pages are known by, since a heading says only what an entry holds. */
        rows: () => {
            const instances = controllers.getController<ILayoutController>(ILayoutController).getSteps().flatMap(step => step.kind === "list" ? step.instances : []);
            return Array.from(container.querySelectorAll(".f-wizard-list .f-accordion__toggle"), toggle => instances.find(instance => `wizard-entry-${instance.pageId}` === toggle.id)?.title);
        }
    };
}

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
            expect((await mount()).progress()).toBe("Step 1 of 4 · Title");
        });

        it("heads the step's box with its section's title", async () => {
            expect((await mount()).heading()).toBe("Title");
        });

        it("moves on with Next and back with Back, each closed at its end", async () => {
            const { back, next, progress } = await mount();

            expect(back().disabled).toBe(true);

            act(() => next()!.click());
            act(() => next()!.click());
            act(() => next()!.click());
            expect(progress()).toBe("Step 4 of 4 · Review");
            expect(next()!.disabled).toBe(true);

            act(() => back().click());
            expect(progress()).toBe("Step 3 of 4 · Seats");
        });

        it("draws the step's page, and shows only the step's section on it", async () => {
            const { container, controllers } = await mount();
            const [step] = controllers.getController<ILayoutController>(ILayoutController).getSteps();

            expect(step.kind).toBe("section");
            expect(container.querySelector(".page-body")!.getAttribute("data-page")).toBe(step.kind === "section" && step.pageId);
            expect(container.querySelector("style")!.textContent).toContain(`.f-section:not([data-section-id="${step.kind === "section" && step.section.id}"])`);
        });
    });

    describe("the review", () => {
        it("comes last, with a card a step and no page drawn", async () => {
            const { container, controllers, heading, progress } = await mount();
            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(3));

            expect([heading(), progress()]).toEqual(["Review", "Step 4 of 4 · Review"]);
            expect(Array.from(container.querySelectorAll(".f-accordion__heading"), title => title.textContent)).toEqual(["Title", "Rows", "Seats"]);
            expect(container.querySelector(".page-body")).toBeNull();
        });

        it("opens a step to change it, which offers the way back in place of Next", async () => {
            const { button, container, controllers, heading, next } = await mount();
            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(3));

            act(() => container.querySelectorAll<HTMLButtonElement>(".f-accordion__actions button")[1].click());
            expect(heading()).toBe("Rows");
            expect(next()).toBeNull();

            act(() => button("Back to review")!.click());
            expect(heading()).toBe("Review");
        });

        it("keeps the cards as the officer left them, after going to change one and coming back", async () => {
            const { button, container, controllers } = await mount();
            const toggles = () => Array.from(container.querySelectorAll<HTMLButtonElement>(".f-accordion__toggle"));
            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(3));

            act(() => toggles()[1].click());
            act(() => container.querySelectorAll<HTMLButtonElement>(".f-accordion__actions button")[0].click());
            act(() => button("Back to review")!.click());

            expect(toggles().map(toggle => toggle.getAttribute("aria-expanded"))).toEqual(["false", "true", "false"]);
        });

        it("opens an entry from its card, offering the way back once the entry is walked", async () => {
            const { button, container, controllers, heading, next } = await mount(await createLinkedForm([{ id: "u1", type: "Car" }], [{ name: "Ann", unitId: "u1" }]));
            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(1));

            act(() => container.querySelector<HTMLButtonElement>(".f-accordion__actions button")!.click());
            expect(heading()).toBe("Person Header");

            act(() => next()!.click());
            expect(heading()).toBe("Unit Header");
            expect(button("Done")).toBeUndefined();

            act(() => button("Back to review")!.click());
            expect(heading()).toBe("Review");
        });
    });

    describe("the review's check", () => {
        /** A box the step draws, standing in for the form's own, since the pages here are only markers. */
        function boxFor(id: string): HTMLInputElement {
            const box = document.createElement("input");
            box.id = id;
            document.body.append(box);
            return box;
        }

        it("checks the report on arriving, marking each box and saying how many errors there are", async () => {
            const { container, controllers } = await mount(await createTestForm());
            controllers.getRulesController().addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(2));

            const firstName = controllers.getFormController().form.getPages()[0].get<SectionModel>(violatorSection).get<FieldModel<TValueType>>(violatorFields.firstName);
            expect(firstName.getIssueSeverity()).toBe(RuleIssueSeverity.error);
            expect(container.querySelector(".f-wizard-review__banner")!.textContent).toContain("1 error to fix");
        });

        it("leaves a report that is only read unchecked", async () => {
            const { controllers } = await mount((await createTestForm()).setMode("viewable"));
            controllers.getRulesController().addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(2));

            expect(controllers.getRulesController().checkedAt).toBeUndefined();
        });

        it("fixes an issue by opening its step, offering the way back, and putting the officer in the box", async () => {
            const { button, container, controllers, heading } = await mount(await createTestForm());
            controllers.getRulesController().addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));
            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(2));
            const box = boxFor(controllers.getRulesController().getIssueCollection().getIssues()[0].field.id!);

            act(() => container.querySelector<HTMLButtonElement>(".f-wizard-review__issue button")!.click());

            expect(heading()).toBe("Violator");
            expect(document.activeElement).toBe(box);
            expect(button("Back to review")).toBeDefined();
        });

        it("fixes a row's issue on its row", async () => {
            const { container, controllers } = await mount();
            controllers.getRulesController().addRuleCollection(new RuleCollection([new RequiredFieldRule(rowFields.name)]));
            act(() => controllers.getController<ILayoutController>(ILayoutController).goToStep(3));

            act(() => container.querySelectorAll<HTMLButtonElement>(".f-wizard-review__issue button")[1].click());

            expect(controllers.getController<ILayoutController>(ILayoutController).rowIndex).toBe(1);
        });
    });

    describe("a section collection", () => {
        const switcher = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLButtonElement>(".f-wizard__rows button"));
        const rowStyle = (container: HTMLElement) => Array.from(container.querySelectorAll("style"), style => style.textContent).find(text => text?.includes("f-section-row"));

        it("offers a button a row, named and numbered, and shows the first", async () => {
            const { container, next } = await mount();
            act(() => next()!.click());

            expect(switcher(container).map(button => button.textContent?.trim())).toEqual(["Rows 1", "Rows 2", "Rows 3"]);
            expect(rowStyle(container)).toContain(`.f-section-row:not([data-row-index="0"])`);
        });

        it("shows the row picked, and opens the next step on its first row", async () => {
            const { container, controllers, next } = await mount();
            act(() => next()!.click());

            act(() => switcher(container)[1].click());
            expect(rowStyle(container)).toContain(`.f-section-row:not([data-row-index="1"])`);
            expect(switcher(container).map(button => button.classList.contains("btn-primary"))).toEqual([false, true, false]);

            act(() => next()!.click());
            expect(controllers.getController<ILayoutController>(ILayoutController).rowIndex).toBe(0);
            expect(switcher(container).map(button => button.textContent?.trim())).toEqual(["Seats 1", "Seats 2"]);
        });

        it("offers no switcher on a section that doesn't repeat", async () => {
            const { container } = await mount();

            expect(container.querySelector(".f-wizard__rows")).toBeNull();
            expect(rowStyle(container)).toBeUndefined();
        });
    });

    describe("a repeating page", () => {
        /** The fixture's violator is shared, so it is a step of its own; the charge, which differs by page, is the list. */
        async function citation(form: FormModel<any>) {
            const mounted = await mount(form);
            act(() => mounted.controllers.getController<ILayoutController>(ILayoutController).goToStep(1));

            return mounted;
        }

        it("is one step listing its entries after its shared sections, with no page drawn", async () => {
            const { container, heading, progress, rows } = await citation(await addCitationPage(await createTestForm()));

            expect(heading()).toBe("Charge");
            expect(progress()).toBe("Step 2 of 3 · Charge");
            expect(rows()).toEqual(["Charge 1", "Charge 2"]);
            expect(container.querySelector(".page-body")).toBeNull();
        });

        it("opens an entry of one section straight onto it, with Done", async () => {
            const { button, container, controllers, heading, next, progress } = await citation(await addCitationPage(await createTestForm()));
            const second = controllers.getFormController().form.getPages()[1].id;

            act(() => container.querySelectorAll<HTMLButtonElement>(".f-wizard-list .f-accordion__actions")[1].querySelector("button")!.click());

            expect([heading(), progress()]).toEqual(["Charge", "Step 2 of 3 · Charge 2 · 1 of 1"]);
            expect(container.querySelector(".page-body")!.getAttribute("data-page")).toBe(second);
            expect(next()).toBeNull();
            expect(button("Done")).toBeDefined();
        });

        it("walks an entry's steps with Edit, Next and Done, and comes back to the list", async () => {
            const { button, container, heading, next, progress, rows } = await mount(await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u1" }, { name: "Bo", unitId: "u2" }]));

            act(() => container.querySelectorAll<HTMLButtonElement>(".f-wizard-list .f-accordion__actions")[1].querySelector("button")!.click());
            expect([heading(), progress()]).toEqual(["Person Header", "Step 1 of 2 · Person 2 · Unit 2 · 1 of 2"]);

            act(() => next()!.click());
            expect(heading()).toBe("Unit Header");
            expect(next()).toBeNull();

            act(() => button("Done")!.click());
            expect(rows()).toEqual(["Person 1 · Unit 1", "Person 2 · Unit 2"]);
        });

        it("goes back to the list from an entry's first step", async () => {
            const { back, container, controllers, rows } = await citation(await createTestForm());

            act(() => container.querySelector<HTMLButtonElement>(".f-wizard-list .f-accordion__actions button")!.click());
            act(() => back().click());

            expect(controllers.getController<ILayoutController>(ILayoutController).instance).toBeUndefined();
            expect(rows()).toEqual(["Charge 1"]);
        });

        it("adds an entry and opens it", async () => {
            const { button, controllers, progress } = await citation(await createTestForm());

            await act(async () => button("Add Charge")!.click());
            await settle();

            expect(controllers.getFormController().form.getPagesFor(citationPage)).toHaveLength(2);
            expect(progress()).toBe("Step 2 of 3 · Charge 2 · 1 of 1");
        });

        /** Whatever shows the user is told, through the manager, rather than the failure vanishing. */
        it("says why an entry couldn't be added or removed", async () => {
            const { button, container, controllers } = await citation(await addCitationPage(await createTestForm()));
            const reported: Array<string> = [];
            controllers.onError(message => reported.push(message));
            const formController = controllers.getFormController();
            vi.spyOn(formController, "addPage").mockRejectedValue(new Error("The host is unreachable."));
            vi.spyOn(formController, "removePage").mockRejectedValue(new Error());

            await act(async () => button("Add Charge")!.click());
            await act(async () => container.querySelectorAll<HTMLButtonElement>(".f-wizard-list .btn-outline-danger")[1].click());
            await settle();

            expect(reported).toEqual(["The host is unreachable.", "The page could not be removed."]);
        });

        it("removes an entry, closing the first's Remove and saying why", async () => {
            const { button, container, controllers, reason, rows } = await citation(await addCitationPage(await createTestForm()));
            const removes = () => Array.from(container.querySelectorAll<HTMLButtonElement>(".f-wizard-list .btn-outline-danger"));

            expect(removes()[0].disabled).toBe(true);
            expect(reason(removes()[0])).toBe("The first page can't be removed");

            await act(async () => removes()[1].click());
            await settle();

            expect(controllers.getFormController().form.getPagesFor(citationPage)).toHaveLength(1);
            expect(rows()).toEqual(["Charge 1"]);
            expect(button("Add Charge")).toBeDefined();
        });

        it("closes Add while the pages are locked, saying why", async () => {
            const { button, reason } = await citation((await createTestForm()).lockPageSet(citationPage));

            expect(button("Add Charge")!.disabled).toBe(true);
            expect(reason(button("Add Charge")!)).toBe("These pages are locked");
        });

        it("offers no Add, Edit or Remove once the form can't be changed, leaving the entries to open", async () => {
            const { button, container } = await citation((await createTestForm()).setMode("viewable"));

            expect(button("Add Charge")).toBeUndefined();
            expect(button("Edit")).toBeUndefined();
            expect(container.querySelector(".btn-outline-danger")).toBeNull();
            expect(container.querySelectorAll(".f-wizard-list .f-accordion__toggle")).toHaveLength(1);
        });

        it("heads an entry by what its page holds, following it as it changes", async () => {
            const { container, controllers } = await citation(await createTestForm());
            const heading = () => container.querySelector(".f-wizard-list .f-accordion__heading")!.textContent;
            const summary = vi.spyOn(TestCitationPage.prototype, "getSummary");

            // nothing changes but what the page says it holds, so only the summary can redraw the list
            summary.mockReturnValue("4-5-10 - Speeding");
            act(() => controllers.getFormController().update({ update: form => setFieldValue(form, chargeSection, chargeFields.offenseDescription, "Speeding") }));

            expect(heading()).toBe("4-5-10 - Speeding");
        });

        it("closes the entries again once the list is left and come back to", async () => {
            const { back, container, next } = await citation(await createTestForm());
            const toggle = () => container.querySelector<HTMLButtonElement>(".f-wizard-list .f-accordion__toggle")!;

            act(() => toggle().click());
            expect(toggle().getAttribute("aria-expanded")).toBe("true");

            act(() => next()!.click());
            act(() => back().click());

            expect(toggle().getAttribute("aria-expanded")).toBe("false");
        });

        /** As a citation with a violation list adds a violation by picking it in the violations panel. */
        it("hands Add to the host when it takes it over, adding no page itself", async () => {
            const { button, controllers } = await citation(await createTestForm());
            const add = vi.fn();
            act(() => controllers.getController<ILayoutController>(ILayoutController).setAddEntry({ add, getDisabledReason: () => undefined }));

            await act(async () => button("Add Charge")!.click());
            await settle();

            expect(add).toHaveBeenCalledWith(controllers.getController<ILayoutController>(ILayoutController).getSteps()[1]);
            expect(controllers.getFormController().form.getPagesFor(citationPage)).toHaveLength(1);
        });

        it("closes Add for the host's reason, the form's own coming first", async () => {
            const { button, controllers, reason } = await citation(await createTestForm());
            const addEntry = { add: () => undefined, getDisabledReason: () => "Violations can only be added while the citation is a draft" };
            act(() => controllers.getController<ILayoutController>(ILayoutController).setAddEntry(addEntry));

            expect(button("Add Charge")!.disabled).toBe(true);
            expect(reason(button("Add Charge")!)).toBe("Violations can only be added while the citation is a draft");

            const locked = await citation((await createTestForm()).lockPageSet(citationPage));
            act(() => locked.controllers.getController<ILayoutController>(ILayoutController).setAddEntry(addEntry));

            expect(locked.reason(locked.button("Add Charge")!)).toBe("These pages are locked");
        });

        /** A pair is added in two updates, the partner second; the entry has to pick it up though its page is the same. */
        it("adds a pair as one entry, opening it with both pages' steps", async () => {
            const { button, progress, rows } = await mount(await createLinkedForm([{ id: "u1", type: "Car" }], [{ name: "Ann", unitId: "u1" }]));

            await act(async () => button("Add Person & Unit")!.click());
            await settle();

            expect(progress()).toBe("Step 1 of 2 · Person 2 · Unit 2 · 1 of 2");

            act(() => button("Back")!.click());
            expect(rows()).toEqual(["Person 1 · Unit 1", "Person 2 · Unit 2"]);
        });

        it("lists a pair as one entry, and removes both together", async () => {
            const { container, controllers, rows } = await mount(await createLinkedForm([{ id: "u1", type: "Car" }, { id: "u2", type: "Van" }], [{ name: "Ann", unitId: "u1" }, { name: "Bo", unitId: "u2" }]));

            expect(rows()).toEqual(["Person 1 · Unit 1", "Person 2 · Unit 2"]);

            await act(async () => container.querySelectorAll<HTMLButtonElement>(".f-wizard-list .btn-outline-danger")[1].click());
            await settle();

            const form = controllers.getFormController().form;
            expect([form.getPagesFor(personPage).length, form.getPagesFor(unitPage).length]).toEqual([1, 1]);
            expect(rows()).toEqual(["Person 1 · Unit 1"]);
        });
    });
});
