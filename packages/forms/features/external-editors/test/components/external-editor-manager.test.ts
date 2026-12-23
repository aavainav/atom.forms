import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement, settle } from "@common/testing";
import { ServicesContext } from "@common/react";
import { IExternalEditorController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { ExternalEditorManager } from "../../src/components/external-editor-manager";
import { IExternalEditor, IExternalEditorService, ExternalEditorService } from "../../src/services/external-editor";
import { fakeForm } from "../fixtures/fake-form";

const easyStreetDraw: IExternalEditor = { kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw", mount: vi.fn() };

/** Mounts the manager over a report, the host having registered the editors given. */
function mount(editors: ReadonlyArray<IExternalEditor> = []) {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());

    const externalEditorService = new ExternalEditorService();
    editors.forEach(editor => externalEditorService.registerEditor(editor));

    const showModal = vi.fn();
    const services = createServices(registration => registration.registerInstance(IExternalEditorService, externalEditorService));
    const { unmount } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ExternalEditorManager, { showModal }))));

    return { externalEditor: controllers.getController<IExternalEditorController>(IExternalEditorController), showModal, unmount };
}

describe("ExternalEditorManager", () => {
    it("lets the form's external fields open the editors the host registered", () => {
        const { externalEditor } = mount([easyStreetDraw]);

        expect(externalEditor.canEdit("diagram")).toBe(true);
        expect(externalEditor.editors).toEqual([easyStreetDraw]);
    });

    it("leaves external fields showing their picture only when the host registered none", () => {
        expect(mount().externalEditor.canEdit("diagram")).toBe(false);
    });

    it("stops opening them as it goes", () => {
        const { externalEditor, unmount } = mount([easyStreetDraw]);

        unmount();

        expect(externalEditor.canEdit("diagram")).toBe(false);
    });

    it("opens an editor in the modals it was handed", async () => {
        const { externalEditor, showModal } = mount([easyStreetDraw]);

        void externalEditor.edit({ kind: "diagram", title: "Diagram" });
        await settle();

        expect(showModal).toHaveBeenCalledWith(expect.objectContaining({ fullscreen: true, title: "Diagram · Easy Street Draw" }));
    });
});
