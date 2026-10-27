import { describe, expect, it, vi } from "vitest";

import { ControllerManager } from "../../src/controllers/controller-manager";
import { IExternalEditorController, IExternalEditorInfo, IExternalEditRequest } from "../../src/controllers/external-editor-controller";

const easyStreetDraw: IExternalEditorInfo = { kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw" };
const crashDesigner: IExternalEditorInfo = { kind: "diagram", title: "Crash Designer", vendor: "crash-designer" };
const drawing = { image: "data:image/svg+xml,<svg/>", vendor: "easy-street-draw" };

describe("ExternalEditorController", () => {
    describe("canEdit", () => {
        it("opens nothing until the host sets an opener", () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);

            expect(controller.canEdit("diagram")).toBe(false);
            expect(controller.editors).toEqual([]);
        });

        it("opens a kind the host has an editor for, and no other", () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            controller.setOpener(async () => undefined, [easyStreetDraw]);

            expect(controller.canEdit("diagram")).toBe(true);
            expect(controller.canEdit("signature")).toBe(false);
        });

        /** A vendor's own document reopens only in that vendor. */
        it("opens existing content only in the vendor that made it", () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            controller.setOpener(async () => undefined, [crashDesigner]);

            expect(controller.canEdit("diagram", "easy-street-draw")).toBe(false);
            expect(controller.canEdit("diagram", "crash-designer")).toBe(true);
        });
    });

    describe("edit", () => {
        it("asks the host's opener, and answers with what it made", async () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            const open = vi.fn(async (_: IExternalEditRequest) => drawing);
            controller.setOpener(open, [easyStreetDraw]);
            const request = { kind: "diagram", title: "Diagram" };

            await expect(controller.edit(request)).resolves.toEqual(drawing);
            expect(open).toHaveBeenCalledWith(request);
        });

        it("answers nothing, asking no one, when no editor can open it", async () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            const open = vi.fn(async () => drawing);
            controller.setOpener(open, [crashDesigner]);

            await expect(controller.edit({ current: drawing, kind: "diagram", title: "Diagram" })).resolves.toBeUndefined();
            expect(open).not.toHaveBeenCalled();
        });
    });

    describe("setOpener", () => {
        it("tells the fields, which render before the host sets it", () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            const changed = vi.fn();
            controller.onChanged(changed);

            controller.setOpener(async () => undefined, [easyStreetDraw]);

            expect(changed).toHaveBeenCalledTimes(1);
        });

        it("says nothing when the same opener and editors are set again, or none is cleared twice", () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            const open = async () => undefined;
            const editors = [easyStreetDraw];
            const changed = vi.fn();
            controller.onChanged(changed);

            controller.setOpener(open, editors);
            controller.setOpener(open, editors);
            controller.setOpener(undefined);
            controller.setOpener(undefined);

            expect(changed).toHaveBeenCalledTimes(2);
        });

        it("forgets the editors with the opener, once it is cleared or the controller is disposed", () => {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);

            controller.setOpener(async () => undefined, [easyStreetDraw]);
            controller.setOpener(undefined, [easyStreetDraw]);
            expect(controller.editors).toEqual([]);
            expect(controller.canEdit("diagram")).toBe(false);

            controller.setOpener(async () => undefined, [easyStreetDraw]);
            controller.dispose();
            expect(controller.canEdit("diagram")).toBe(false);
        });
    });
});
