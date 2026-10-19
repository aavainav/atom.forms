// @vitest-environment jsdom
import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";

import FWizard from "../../src/components/wizard/wizard";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { FormModel } from "../../src/models/form";
import { addCitationPage, createTestForm } from "../fixtures/citation-form";

/** The wizard over a report, each page drawn as a marker naming it. */
async function mount(form?: FormModel<any>) {
    const controllers = new ControllerManager();
    controllers.loadForm(form ?? await createTestForm());
    controllers.getNavigationController().setPageIds(controllers.getFormController().form.getPages().map(page => page.id!));

    const { container } = mountElement(createElement(FWizard, {
        controllers,
        renderPage: pageId => createElement("div", { className: "page-body", "data-page": pageId })
    }));

    return {
        back: () => container.querySelector<HTMLButtonElement>("#wizard-back")!,
        container,
        controllers,
        next: () => container.querySelector<HTMLButtonElement>("#wizard-next")!,
        progress: () => container.querySelector(".f-wizard__progress")?.textContent
    };
}

describe("FWizard", () => {
    it("shows where the officer is: the step of how many, and what it is", async () => {
        expect((await mount()).progress()).toBe("Step 1 of 2 · Violator");
    });

    it("heads the step's box with its section's title", async () => {
        const { container } = await mount();

        expect(container.querySelector(".f-wizard__step > .f-wizard__heading")?.textContent).toBe("Violator");
    });

    it("moves on with Next and back with Back, each closed at its end", async () => {
        const { back, next, progress } = await mount();

        expect(back().disabled).toBe(true);

        act(() => next().click());
        expect(progress()).toBe("Step 2 of 2 · Charge");
        expect(next().disabled).toBe(true);

        act(() => back().click());
        expect(progress()).toBe("Step 1 of 2 · Violator");
    });

    it("draws the step's page, and shows only the step's section on it", async () => {
        const { container, controllers } = await mount(await addCitationPage(await createTestForm()));
        const [step] = controllers.getLayoutController().getSteps();

        expect(container.querySelector(".page-body")!.getAttribute("data-page")).toBe(step.pageId);
        expect(container.querySelector("style")!.textContent).toContain(`.f-section:not([data-section-id="${step.section.id}"])`);
    });
});
