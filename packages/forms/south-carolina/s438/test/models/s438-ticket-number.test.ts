import { describe, expect, it } from "vitest";
import { AssignNumber, ControllerManager } from "@forms/core";

import { S438FormModel } from "../../src/models/s438-form";
import { createForm, createTrialForm } from "../fixtures/form";

/** Deals T1, T2 and so on, in the order asked. */
function dealer(): AssignNumber {
    let next = 0;
    return async () => `T${++next}`;
}

/** The ticket number on each violation, first to last, as the report data carries them. */
function ticketNumbers(form: S438FormModel): Array<string | undefined> {
    const data = form.mapper.extract(form);

    return form.getCitationType() === "trial"
        ? [data.trialViolationTicketNumber, ...(data.additionalTrialViolations ?? []).map(violation => violation.trialViolationTicketNumber)]
        : [data.violationTicketNumber, ...(data.additionalViolations ?? []).map(violation => violation.violationTicketNumber)];
}

describe("the S438 ticket number", () => {
    /** Each violation is a ticket of its own. */
    it("is dealt for each violation on a court citation", async () => {
        const form = await createForm();
        const numbered = await (await form.ensurePageCount(form.frontPage, 2)).assignNumbers(dealer());

        expect(ticketNumbers(numbered)).toEqual(["T1", "T2"]);
    });

    it("is dealt for each violation on a trial citation", async () => {
        const form = await createTrialForm();
        const numbered = await (await form.ensurePageCount(form.trialPage, 2)).assignNumbers(dealer());

        expect(ticketNumbers(numbered)).toEqual(["T1", "T2"]);
    });

    it("is dealt again for a violation the officer adds", async () => {
        const controllers = new ControllerManager();
        const form = await (await createForm()).assignNumbers(dealer());

        controllers.loadForm(form);
        controllers.getFormController<S438FormModel>().setAssignNumber(async () => "T9");
        await controllers.getFormController<S438FormModel>().addPage(form.frontPage);

        expect(ticketNumbers(controllers.getFormController<S438FormModel>().form)).toEqual(["T1", "T9"]);
    });
});

describe("the S438 report number", () => {
    it("is the first violation's ticket number on a court citation", async () => {
        const form = await createForm();
        const numbered = await (await form.ensurePageCount(form.frontPage, 2)).assignNumbers(dealer());

        expect(numbered.getReportNumber()).toBe("T1");
    });

    it("is the first violation's ticket number on a trial citation", async () => {
        const form = await createTrialForm();
        const numbered = await (await form.ensurePageCount(form.trialPage, 2)).assignNumbers(dealer());

        expect(numbered.getReportNumber()).toBe("T1");
    });

    it("is undefined until the host deals one", async () => {
        expect((await createForm()).getReportNumber()).toBeUndefined();
    });

    it("is called a ticket number", async () => {
        expect((await createForm()).getReportNumberTerm()).toBe("ticket number");
    });
});
