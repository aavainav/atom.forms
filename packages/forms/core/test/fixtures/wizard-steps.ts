import { IWizardListStep, IWizardSectionStep, WizardStep } from "../../src/controllers/layout-controller";

/** The step, as the list step the test knows it to be; fails the test when it is any other kind. */
export function listStep(step: WizardStep | undefined): IWizardListStep {
    if (step?.kind !== "list") {
        throw new Error(`Expected a list step, but found ${step ? `a ${step.kind} step` : "no step"}.`);
    }

    return step;
}

/** The step, as the section step the test knows it to be; fails the test when it is any other kind. */
export function sectionStep(step: WizardStep | undefined): IWizardSectionStep {
    if (step?.kind !== "section") {
        throw new Error(`Expected a section step, but found ${step ? `a ${step.kind} step` : "no step"}.`);
    }

    return step;
}
