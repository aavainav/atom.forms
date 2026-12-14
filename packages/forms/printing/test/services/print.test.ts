import { beforeEach, describe, expect, it, vi } from "vitest";
import { IPrintController, IPrintCopy, ControllerManager, FormMode, FormModel, StringFieldModel } from "@forms/core";

import { allPagesCopyId, publicCopyId, PrintService } from "../../src/services/print";
import { createForm, createPersonalForm, IPersonalFields } from "../fixtures/form";

function copy(id: string, pages: Array<string>, overrides: Partial<IPrintCopy> = {}): IPrintCopy {
    return { id, name: id, pages, ...overrides };
}

/** The boxes blacked out on the form, by key. */
function getRedacted(form: FormModel<object>, fields: IPersonalFields): Array<string> {
    return (Object.keys(fields) as Array<keyof IPersonalFields>).filter(key => form.getFirstField<StringFieldModel>(fields[key]).getIsRedacted());
}

/** Loads the form into real controllers in the mode given, with the print controller's `begin` and `end` watched. */
function load(form: FormModel<object>, mode: FormMode = "editable") {
    const controllers = new ControllerManager();
    controllers.loadForm<FormModel<object>>(form.setMode(mode));

    const printController = controllers.getController<IPrintController>(IPrintController);
    vi.spyOn(printController, "begin");
    vi.spyOn(printController, "end");

    return { controllers, formController: controllers.getFormController(), printController: vi.mocked(printController) };
}

describe("PrintService", () => {
    let service: PrintService;

    beforeEach(() => {
        service = new PrintService({});
    });

    describe("getCopies", () => {
        /** Every form prints, whether or not it declares copies of its own. */
        it("falls back to a copy of every page for a form that declares none", async () => {
            const copies = service.getCopies(await createForm("s438", ["front-page", "notice-page"]));

            expect(copies).toHaveLength(1);
            expect(copies[0].id).toBe(allPagesCopyId);
            expect(copies[0].pages).toEqual(["front-page", "notice-page"]);
            expect(copies[0].layout).toBe("top-down");
        });

        it("answers the copies a form declares", async () => {
            const copies = [copy("violator", ["front-page"]), copy("court", ["notice-page"])];

            expect(service.getCopies(await createForm("s438", ["front-page", "notice-page"], copies))).toEqual(copies);
        });

        it("adds a public copy of every page after the form's own, blacking out the kinds its boxes hold", async () => {
            const { form } = await createPersonalForm([copy("court", ["person-page"])]);
            const copies = service.getCopies(form);

            expect(copies.map(candidate => candidate.id)).toEqual(["court", publicCopyId]);
            expect(copies[1]).toEqual({ id: publicCopyId, name: "Public copy", description: "Every page, with every box holding personal information blacked out.", layout: "top-down", pages: ["person-page"], redacts: ["person", "vehicle"] });
        });

        it("adds it after the copy of every page, for a form declaring none of its own", async () => {
            const { form } = await createPersonalForm();

            expect(service.getCopies(form).map(candidate => candidate.id)).toEqual([allPagesCopyId, publicCopyId]);
        });

        /** It would black out nothing while saying it had. */
        it("offers no public copy of a form whose boxes hold nothing personal", async () => {
            expect(service.getCopies(await createForm("s438", ["front-page"])).map(candidate => candidate.id)).toEqual([allPagesCopyId]);
        });
    });

    describe("print", () => {
        beforeEach(() => {
            vi.spyOn(window, "print").mockImplementation(() => {});
            vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 0; });
        });

        it("refuses a copy id the form does not declare", async () => {
            const { controllers } = load(await createForm("s438", ["front-page"]));

            await expect(service.print(controllers, { copyId: "nothing" }))
                .rejects.toThrowError("s438 has no copy with the id of nothing.");
        });

        /** Two copies under one id would leave the second unreachable, since a copy is found by id. */
        it("refuses an id more than one copy carries", async () => {
            const { controllers } = load(await createForm("s438", ["front-page", "notice-page"], [copy("violator", ["front-page"]), copy("violator", ["notice-page"])]));

            await expect(service.print(controllers, { copyId: "violator" }))
                .rejects.toThrowError("s438 has more than one copy with the id of violator.");
        });

        /** Failing here is better than printing a blank sheet for a page the form does not carry. */
        it("refuses a copy naming a page the form does not carry", async () => {
            const { controllers } = load(await createForm("s438", ["front-page"], [copy("violator", ["front-page", "missing-page"])]));

            await expect(service.print(controllers, { copyId: "violator" }))
                .rejects.toThrowError("The copy violator of s438 names the page missing-page, which the form does not carry.");
        });

        it("names the copy in the print state, through both passes", async () => {
            const { controllers, printController } = load(await createForm("s438", ["front-page", "notice-page"], [copy("court", ["front-page"], { name: "Court copy" })]));

            await service.print(controllers, { copyId: "court" });

            expect(printController.begin.mock.calls.map(([state]) => [state.copyId, state.copyName])).toEqual([["court", "Court copy"], ["court", "Court copy"]]);
        });

        /** Every page of a print carries the time it began, so the second pass keeps the first's. */
        it("stamps the time the print began, once for both passes", async () => {
            const { controllers, printController } = load(await createForm("s438", ["front-page"]));
            const before = Date.now();

            await service.print(controllers, { copyId: allPagesCopyId });

            const [first, second] = printController.begin.mock.calls.map(([state]) => state.printedAt);
            expect(second).toBe(first);
            expect(first.getTime()).toBeGreaterThanOrEqual(before);
            expect(first.getTime()).toBeLessThanOrEqual(Date.now());
        });

        /** A print is a copy of the record, so it renders exactly as viewing a finished one would. */
        describe("mode", () => {
            it.each(["editable", "reviewable"] as const)("is viewable for the duration of the print, when it started out %s", async (mode) => {
                const { controllers, formController, printController } = load(await createForm("s438", ["front-page"]), mode);

                let modeWhilePrinting: FormMode | undefined;
                printController.begin.mockImplementation(() => { modeWhilePrinting = formController.form.mode; });

                await service.print(controllers, { copyId: allPagesCopyId });

                expect(modeWhilePrinting).toBe("viewable");
            });

            it.each(["editable", "reviewable"] as const)("restores the original form object once the print finishes, when it started out %s", async (mode) => {
                const { controllers, formController } = load(await createForm("s438", ["front-page"]), mode);
                const original = formController.form;

                await service.print(controllers, { copyId: allPagesCopyId });

                expect(formController.form).toBe(original);
            });

            it("leaves a form already viewable alone, rather than replacing it and back again", async () => {
                const { controllers, formController } = load(await createForm("s438", ["front-page"]), "viewable");
                const original = formController.form;
                const setForm = vi.spyOn(formController, "setForm");

                await service.print(controllers, { copyId: allPagesCopyId });

                expect(setForm).not.toHaveBeenCalled();
                expect(formController.form).toBe(original);
            });
        });

        /** A public copy goes out with what identifies anyone blacked out, and the report itself is never changed. */
        describe("redaction", () => {
            it("blacks out the kinds the copy names while it prints, and nothing else", async () => {
                const { fields, form } = await createPersonalForm([copy("press", ["person-page"], { redacts: ["person"] })]);
                const { controllers, formController, printController } = load(form);

                let redactedWhilePrinting: Array<string> = [];
                printController.begin.mockImplementation(() => { redactedWhilePrinting = getRedacted(formController.form, fields); });

                await service.print(controllers, { copyId: "press" });

                expect(redactedWhilePrinting).toEqual(["lastName"]);
            });

            it("puts back the very form once the print finishes, with nothing blacked out", async () => {
                const { fields, form } = await createPersonalForm();
                const { controllers, formController } = load(form);
                const original = formController.form;

                await service.print(controllers, { copyId: publicCopyId });

                expect(formController.form).toBe(original);
                expect(getRedacted(formController.form, fields)).toEqual([]);
            });

            it("switches a form already viewable when its copy blacks something out, then puts it back", async () => {
                const { fields, form } = await createPersonalForm();
                const { controllers, formController } = load(form, "viewable");
                const original = formController.form;
                const setForm = vi.spyOn(formController, "setForm");

                await service.print(controllers, { copyId: publicCopyId });

                expect(setForm.mock.calls.map(([printed]) => getRedacted(printed, fields))).toEqual([["lastName", "plate"], []]);
                expect(setForm).toHaveBeenLastCalledWith(original);
                expect(formController.form).toBe(original);
            });

            it("names what it blacks out in the print state, through both passes", async () => {
                const { form } = await createPersonalForm();
                const { controllers, printController } = load(form);

                await service.print(controllers, { copyId: publicCopyId });

                expect(printController.begin.mock.calls.map(([state]) => state.redacts)).toEqual([["person", "vehicle"], ["person", "vehicle"]]);
            });

            it("blacks out nothing for a copy naming nothing to", async () => {
                const { fields, form } = await createPersonalForm([copy("court", ["person-page"])]);
                const { controllers, formController, printController } = load(form);

                let redactedWhilePrinting: Array<string> | undefined;
                printController.begin.mockImplementation(() => { redactedWhilePrinting = getRedacted(formController.form, fields); });

                await service.print(controllers, { copyId: "court" });

                expect(redactedWhilePrinting).toEqual([]);
                expect(printController.begin.mock.calls.map(([state]) => state.redacts)).toEqual([[], []]);
            });
        });
    });
});
