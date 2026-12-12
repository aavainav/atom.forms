import { beforeEach, describe, expect, it, vi } from "vitest";
import { fake } from "@common/testing";
import { IPrintController, IPrintCopy, ControllerManager, FormMode, FormModel } from "@forms/core";

import { allPagesCopyId, PrintService } from "../../src/services/print";
import { catalogItem } from "../fixtures/catalog-item";

function copy(id: string, pages: Array<string>, overrides: Partial<IPrintCopy> = {}): IPrintCopy {
    return { id, name: id, pages, ...overrides };
}

/** Stands in for a form: the service reads and switches only `mode`, and the controllers know a form by its `id`. */
function fakeForm(mode: FormMode): FormModel<any> {
    return fake<FormModel<any>>(FormModel, {
        id: "form-1",
        mode,
        setMode: (next: FormMode) => fakeForm(next),
        // a fake holds no behaviors, so running them leaves it as it is
        applyBehaviors(this: FormModel<any>) {
            return this;
        },
        // a fake holds no hints, so hinting leaves it as it is
        hintFields(this: FormModel<any>) {
            return this;
        }
    });
}

/** Real controllers over a fake form, with the print controller's `begin` and `end` watched. */
function controllersFake(mode: FormMode) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm(mode));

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
        /** Every form prints, whether or not it has been given copies of its own. */
        it("falls back to a copy of every page for a form that registered none", () => {
            const copies = service.getCopies(catalogItem("s438", "front-page", "notice-page"));

            expect(copies).toHaveLength(1);
            expect(copies[0].id).toBe(allPagesCopyId);
            expect(copies[0].pages).toEqual(["front-page", "notice-page"]);
            expect(copies[0].layout).toBe("top-down");
        });

        it("answers the copies a form registered", () => {
            const item = catalogItem("s438", "front-page", "notice-page");
            service.registerProfiles({ name: "s438", version: "1.0.0" }, [copy("violator", ["front-page"])]);

            expect(service.getCopies(item).map(entry => entry.id)).toEqual(["violator"]);
        });

        /** The list is copied on the way out, so a caller cannot reach the registered set through it. */
        it("hands back a copy of the registered set", () => {
            const item = catalogItem("s438", "front-page");
            service.registerProfiles({ name: "s438", version: "1.0.0" }, [copy("violator", ["front-page"])]);

            service.getCopies(item).push(copy("extra", ["front-page"]));

            expect(service.getCopies(item)).toHaveLength(1);
        });

        it("keeps the copies of two versions of the same form apart", () => {
            service.registerProfiles({ name: "s438", version: "1.0.0" }, [copy("violator", ["front-page"])]);
            service.registerProfiles({ name: "s438", version: "2.0.0" }, [copy("court", ["front-page"])]);

            const v1 = { ...catalogItem("s438", "front-page"), version: "1.0.0" };
            const v2 = { ...catalogItem("s438", "front-page"), version: "2.0.0" };

            expect(service.getCopies(v1).map(entry => entry.id)).toEqual(["violator"]);
            expect(service.getCopies(v2).map(entry => entry.id)).toEqual(["court"]);
        });
    });

    describe("registerProfiles", () => {
        /** A set registered without a version could never match a resolved catalog item. */
        it("refuses an identity that names no version", () => {
            expect(() => service.registerProfiles({ name: "s438" }, [copy("violator", ["front-page"])]))
                .toThrowError("Print profiles must be registered with the version of the form they belong to, but those for s438 named none.");
        });

        it("refuses a second set for the same identity", () => {
            service.registerProfiles({ name: "s438", version: "1.0.0" }, [copy("violator", ["front-page"])]);

            expect(() => service.registerProfiles({ name: "s438", version: "1.0.0" }, [copy("court", ["front-page"])]))
                .toThrowError("Print profiles for the form with the name of s438 and version 1.0.0 have already been registered.");
        });

        /** Two copies under one id would make the second unreachable, since a copy is resolved by id. */
        it("refuses two copies carrying the same id", () => {
            expect(() => service.registerProfiles({ name: "s438", version: "1.0.0" }, [
                copy("violator", ["front-page"]),
                copy("violator", ["notice-page"])
            ])).toThrowError("More than one print profile for s438 carries the id violator.");
        });

        it("accepts a set whose ids are distinct", () => {
            expect(() => service.registerProfiles({ name: "s438", version: "1.0.0" }, [
                copy("violator", ["front-page"]),
                copy("court", ["notice-page"])
            ])).not.toThrow();
        });

        it("accepts an empty set, which then answers as registered rather than falling back", () => {
            service.registerProfiles({ name: "s438", version: "1.0.0" }, []);

            expect(service.getCopies(catalogItem("s438", "front-page"))).toEqual([]);
        });
    });

    describe("print", () => {
        /** The controllers are only reached after the copy has been resolved and checked, so empty ones will do. */
        const controllers = new ControllerManager();

        it("refuses a copy id the form does not publish", async () => {
            const item = catalogItem("s438", "front-page");

            await expect(service.print(controllers, item, { copyId:"nothing" }))
                .rejects.toThrowError("No copy with the id of nothing is registered for s438.");
        });

        /** Failing here is better than printing a blank sheet for a page the form does not carry. */
        it("refuses a copy naming a page the form does not carry", async () => {
            service.registerProfiles({ name: "s438", version: "1.0.0" }, [copy("violator", ["front-page", "missing-page"])]);
            const item = catalogItem("s438", "front-page");

            await expect(service.print(controllers, item, { copyId:"violator" }))
                .rejects.toThrowError("The copy violator of s438 names the page missing-page, which the form does not carry.");
        });

        /** A print is a copy of the record, so it renders exactly as viewing a finished one would. */
        describe("mode", () => {
            beforeEach(() => {
                vi.spyOn(window, "print").mockImplementation(() => {});
                vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { callback(0); return 0; });
            });

            it.each(["editable", "reviewable"] as const)("is viewable for the duration of the print, when it started out %s", async (mode) => {
                const item = catalogItem("s438", "front-page");
                const { controllers, formController, printController } = controllersFake(mode);

                let modeWhilePrinting: FormMode | undefined;
                printController.begin.mockImplementation(() => { modeWhilePrinting = formController.form.mode; });

                await service.print(controllers, item, { copyId:allPagesCopyId });

                expect(modeWhilePrinting).toBe("viewable");
            });

            it.each(["editable", "reviewable"] as const)("restores the original form object once the print finishes, when it started out %s", async (mode) => {
                const item = catalogItem("s438", "front-page");
                const { controllers, formController } = controllersFake(mode);
                const original = formController.form;

                await service.print(controllers, item, { copyId:allPagesCopyId });

                expect(formController.form).toBe(original);
            });

            it("leaves a form already viewable alone, rather than replacing it and back again", async () => {
                const item = catalogItem("s438", "front-page");
                const { controllers, formController } = controllersFake("viewable");
                const original = formController.form;
                const setForm = vi.spyOn(formController, "setForm");

                await service.print(controllers, item, { copyId:allPagesCopyId });

                expect(setForm).not.toHaveBeenCalled();
                expect(formController.form).toBe(original);
            });
        });
    });
});
