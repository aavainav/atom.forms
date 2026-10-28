import { describe, expect, it } from "vitest";
import { ILayoutController, INavigationController, IWizardListStep, ControllerManager, WizardStep } from "@forms/core";

import { S438FormModel } from "../../src/models/s438-form";
import { createForm, createTrialForm } from "../fixtures/form";

/** The wizard's steps over the citation, laid out in the form's own page order. */
function steps(form: S438FormModel) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);
    controllers.getController<INavigationController>(INavigationController).setPageIds(form.getPages().map(page => page.id!));

    return controllers.getController<ILayoutController>(ILayoutController).getSteps();
}

/** The step, as the list step the test knows it to be; fails the test when it is any other kind. */
function listStep(step: WizardStep | undefined): IWizardListStep {
    if (step?.kind !== "list") {
        throw new Error(`Expected a list step, but found ${step ? `a ${step.kind} step` : "no step"}.`);
    }

    return step;
}

describe("the S438 in the wizard layout", () => {
    /** Only the violation differs between charge pages, so the rest is walked once and the violations listed. */
    it("walks a court citation's shared sections once, lists its violations, and ends on the review", async () => {
        const court = steps(await createForm());

        expect(court.map(step => step.title)).toEqual(["Violator", "Vehicle", "Owner", "Court", "Violation", "Violation Location", "Arresting Officer", "Ticket Number", "Review"]);
        expect(listStep(court[4]).instances.map(instance => instance.title)).toEqual(["Violation 1"]);
    });

    it("walks a trial citation's the same way, with its notes and court information", async () => {
        expect(steps(await createTrialForm()).map(step => step.title)).toEqual(["Notes", "Violator", "Vehicle", "Owner", "Court", "Violation", "Violation Location", "Arresting Officer", "Court Information", "Ticket Number", "Review"]);
    });
});
