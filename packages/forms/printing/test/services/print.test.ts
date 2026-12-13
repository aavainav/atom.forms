import { beforeEach, describe, expect, it, vi } from "vitest";
import { IPrintController, IPrintCopy, ControllerManager, FormMode, FormModel } from "@forms/core";

import { allPagesCopyId, PrintService } from "../../src/services/print";
import { createForm } from "../fixtures/form";

function copy(id: string, pages: Array<string>, overrides: Partial<IPrintCopy> = {}): IPrintCopy {
    return { id, name: id, pages, ...overrides };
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
    });
});
