import { afterEach, describe, expect, it, vi } from "vitest";
import { citationWorkflow, IActor, ILayoutController, INavigationController, IWizardListStep, ControllerManager, FormModel, RuleIssueCollection, WizardStep } from "@forms/core";
import { WorkflowService } from "@forms/workflow";

import { DemoCitationFormModel } from "../../src/models/demo-citation-form";
import { DemoCitationFormSchema } from "../../src/models/demo-citation-schema";
import { createForm } from "../fixtures/form";

const officer: IActor = { id: "officer-1", name: "Officer One" };

/** The step, as the list step the test knows it to be; fails the test when it is any other kind. */
function listStep(step: WizardStep | undefined): IWizardListStep {
    if (step?.kind !== "list") {
        throw new Error(`Expected a list step, but found ${step ? `a ${step.kind} step` : "no step"}.`);
    }

    return step;
}

describe("DemoCitationFormModel", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("starts with one citation page and the notice page", async () => {
        const form = await createForm();

        expect(form.getCitationPages()).toHaveLength(1);
        expect(form.getNoticePage()).toBeDefined();
    });

    /** The clock is pinned, so a run crossing midnight compares against the day the form was stamped. */
    it("stamps today's date on the violation and closes it, and the time, which stays open", async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(2026, 5, 15, 9, 30));
        const charge = (await createForm()).getCitationPages()[0].getChargeSection();

        expect(charge.getViolationDate().getValue()).toBe("2026-06-15");
        expect(charge.getViolationDate().getIsEnabled()).toBe(false);
        expect(charge.getViolationTime().getValue()).toBe("0930");
        expect(charge.getViolationTime().getIsEnabled()).toBe(true);
    });

    /** The host deals each charge its number as the page comes into being, so the form itself leaves it blank. */
    it("leaves each charge's citation number to the host", async () => {
        const schema = FormModel.getSchema<DemoCitationFormSchema>(DemoCitationFormModel);

        expect((await createForm()).getCitationPages()[0].getChargeSection().getCitationNumber().getValue()).toBe("");
        expect(schema.chargeFields.chargeCitationNumber.numberedBy).toBe("host");
    });

    it("answers the first charge's citation number as its report number, once the host has dealt one", async () => {
        const form = await createForm();

        expect(form.getReportNumber()).toBeUndefined();
        expect((await form.mapper.populate(form, { data: { chargeCitationNumber: "DC-0042" } })).getReportNumber()).toBe("DC-0042");
    });

    it("calls its report number a citation number", async () => {
        expect((await createForm()).getReportNumberTerm()).toBe("citation number");
    });

    it("titles each section, which heads its step in the wizard layout", () => {
        const schema = FormModel.getSchema<DemoCitationFormSchema>(DemoCitationFormModel);
        const sections = [schema.violatorSection, schema.vehicleSection, schema.chargeSection, schema.officerSection, schema.courtSection];

        expect(sections.map(section => section.title)).toEqual(["Violator", "Vehicle", "Violation", "Officer", "Court"]);
    });

    /** Only the violation differs between its pages, so the wizard walks the rest once and lists the violations. */
    it("lays out in the wizard as its shared sections, a list of its violations, the court, and the review", async () => {
        const controllers = new ControllerManager();
        const form = await createForm();
        controllers.loadForm(form);
        controllers.getController<INavigationController>(INavigationController).setPageIds(form.getPages().map(page => page.id!));

        const steps = controllers.getController<ILayoutController>(ILayoutController).getSteps();

        expect(steps.map(step => [step.kind, step.title])).toEqual([["section", "Violator"], ["section", "Vehicle"], ["list", "Violation"], ["section", "Officer"], ["section", "Court"], ["review", "Review"]]);
        expect(listStep(steps[2]).instances.map(instance => instance.title)).toEqual(["Violation 1"]);
    });

    /** Printing adds its public copy after these, blacking out the kinds its boxes hold. */
    it("tags its boxes with three kinds of personal information, and declares its violator and court copies", async () => {
        const form = await createForm();

        expect(form.getPersonalInformationKinds()).toEqual(["address", "person", "vehicle"]);
        expect(form.printCopies.map(copy => copy.id)).toEqual(["violator", "court"]);
    });

    describe("its workflow", () => {
        const service = new WorkflowService();

        it("is the citation workflow", async () => {
            expect((await createForm()).workflow).toBe(citationWorkflow);
        });

        it("closes the citation once it is issued", async () => {
            const issued: DemoCitationFormModel = service.transition(await createForm(), "issue", officer, { issues: new RuleIssueCollection(), role: "author" });

            expect(issued.status).toBe("issued");
            expect(issued.mode).toBe("viewable");
        });
    });
});

describe("its names for dictation", () => {
    const schema = FormModel.getSchema<DemoCitationFormSchema>(DemoCitationFormModel);

    it("knows the citation number, plate and badge by names easier to say", () => {
        expect(schema.chargeFields.chargeCitationNumber.dictationNames).toEqual(["citation"]);
        expect(schema.vehicleFields.vehiclePlate.dictationNames).toEqual(["plate", "tag"]);
        expect(schema.officerFields.officerBadgeNumber.dictationNames).toEqual(["badge"]);
    });
});
