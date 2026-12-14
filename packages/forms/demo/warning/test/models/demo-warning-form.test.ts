import { afterEach, describe, expect, it, vi } from "vitest";
import { warningWorkflow, IActor, ILayoutController, INavigationController, IPagePosition, ControllerManager, FormModel, RuleIssueCollection } from "@forms/core";
import { WorkflowService } from "@forms/workflow";

import { DemoWarningFormModel } from "../../src/models/demo-warning-form";
import { DemoWarningFormSchema } from "../../src/models/demo-warning-schema";
import { createForm } from "../fixtures/form";

const officer: IActor = { id: "officer-1", name: "Officer One" };

describe("DemoWarningFormModel", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("starts with its one page", async () => {
        expect((await createForm()).getWarningPageCollection().pages).toHaveLength(1);
    });

    /** The host deals the warning its number as it starts, so the form itself leaves it blank. */
    it("leaves the warning number to the host", async () => {
        const schema = FormModel.getSchema<DemoWarningFormSchema>(DemoWarningFormModel);

        expect((await createForm()).getWarningPage().getHeaderSection().getWarningNumber().getValue()).toBe("");
        expect(schema.headerFields.headerWarningNumber.numberedBy).toBe("host");
    });

    it("asks the host for a new warning's number", async () => {
        const asked: Array<IPagePosition> = [];
        const form = await (await createForm()).assignNumbers(async page => {
            asked.push(page);
            return "W2600001";
        });

        expect(asked).toEqual([{ page: "warning-page", pageOrdinal: 0 }]);
        expect(form.getReportNumber()).toBe("W2600001");
    });

    it("answers the warning number as its report number, once the host has dealt one", async () => {
        const form = await createForm();

        expect(form.getReportNumber()).toBeUndefined();
        expect((await form.mapper.populate(form, { data: { headerWarningNumber: "W2600042" } })).getReportNumber()).toBe("W2600042");
    });

    it("calls its report number a warning number", async () => {
        expect((await createForm()).getReportNumberTerm()).toBe("warning number");
    });

    it("titles each section, which heads its step in the wizard layout", () => {
        const schema = FormModel.getSchema<DemoWarningFormSchema>(DemoWarningFormModel);
        const sections = [schema.headerSection, schema.personSection, schema.vehicleSection, schema.stopSection, schema.reasonSection, schema.officerSection];

        expect(sections.map(section => section.title)).toEqual(["Warning", "Person", "Vehicle", "Stop", "Reason", "Officer"]);
    });

    it("lays out in the wizard as a step per section, then the review", async () => {
        const controllers = new ControllerManager();
        const form = await createForm();
        controllers.loadForm(form);
        controllers.getController<INavigationController>(INavigationController).setPageIds(form.getPages().map(page => page.id!));

        const steps = controllers.getController<ILayoutController>(ILayoutController).getSteps();

        expect(steps.map(step => [step.kind, step.title])).toEqual([["section", "Warning"], ["section", "Person"], ["section", "Vehicle"], ["section", "Stop"], ["section", "Reason"], ["section", "Officer"], ["review", "Review"]]);
    });

    /** Printing adds its public copy after this, blacking out the kinds its boxes hold. */
    it("tags its boxes with three kinds of personal information, and declares the person's copy", async () => {
        const form = await createForm();

        expect(form.getPersonalInformationKinds()).toEqual(["address", "person", "vehicle"]);
        expect(form.printCopies.map(copy => copy.id)).toEqual(["person"]);
    });

    describe("its workflow", () => {
        const service = new WorkflowService();

        it("is the warning workflow", async () => {
            expect((await createForm()).workflow).toBe(warningWorkflow);
        });

        /** Issue stamps them, so they are locked before then too. */
        it("starts with the date and time issued locked and blank", async () => {
            const section = (await createForm()).getWarningPage().getOfficerSection();

            expect([section.getIssuedDate().getIsLocked(), section.getIssuedTime().getIsLocked()]).toEqual([true, true]);
            expect([section.getIssuedDate().getValue(), section.getIssuedTime().getValue()]).toEqual(["", ""]);
        });

        /** The clock is pinned, so a run crossing midnight compares against the day the warning was issued. */
        it("stamps the date and time issued, closed, and closes the warning once it is issued", async () => {
            vi.useFakeTimers({ toFake: ["Date"] });
            vi.setSystemTime(new Date(2026, 5, 15, 9, 30));

            const issued: DemoWarningFormModel = service.transition(await createForm(), "issue", officer, { issues: new RuleIssueCollection(), role: "author" });
            const section = issued.getWarningPage().getOfficerSection();

            expect([section.getIssuedDate().getValue(), section.getIssuedTime().getValue()]).toEqual(["2026-06-15", "0930"]);
            expect([section.getIssuedDate().getIsEnabled(), section.getIssuedTime().getIsEnabled()]).toEqual([false, false]);
            expect(issued.status).toBe("issued");
            expect(issued.mode).toBe("viewable");
        });
    });
});

describe("its names for dictation", () => {
    const schema = FormModel.getSchema<DemoWarningFormSchema>(DemoWarningFormModel);

    it("knows the warning number, plate and badge by names easier to say", () => {
        expect(schema.headerFields.headerWarningNumber.dictationNames).toEqual(["warning"]);
        expect(schema.vehicleFields.vehiclePlate.dictationNames).toEqual(["plate", "tag"]);
        expect(schema.officerFields.officerBadgeNumber.dictationNames).toEqual(["badge"]);
    });

    it("names Other and its text by the words said, not the label", () => {
        expect(schema.reasonFields.reasonOther.dictationNames).toEqual(["other"]);
        expect(schema.reasonFields.reasonOtherSpecify.dictationNames).toEqual(["specify"]);
    });
});
