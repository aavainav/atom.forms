import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount } from "@common/testing";
import { IExternalEditorController, ControllerManager, IExternalContent } from "@forms/core";

import { DiagramSection } from "../../../src/components/narrative-page/diagram-section";
import { DemoCrashFormModel } from "../../../src/models/demo-crash-form";
import { createForm } from "../../fixtures/form";

const drawing: IExternalContent = { image: "data:image/svg+xml,<svg/>", vendor: "sketch-pad" };

/** Mounts the diagram over a real form, with a host offering one diagram editor that hands back the drawing given, or nothing for null, as backing out does. */
async function mountDiagram(edited: IExternalContent | null = drawing) {
    const controllers = new ControllerManager();
    controllers.loadForm(await createForm());

    const open = vi.fn(async () => edited ?? undefined);
    controllers.getController<IExternalEditorController>(IExternalEditorController).setOpener(open, [{ kind: "diagram", title: "Sketch pad", vendor: "sketch-pad" }]);

    const controller = controllers.getFormController<DemoCrashFormModel>();
    const page = controller.form.getNarrativePage();
    const binding = controller.getPageBinding(controller.form.narrativePage, page.id!).getSection(page.diagramSection);
    const { container } = mount(createElement(DiagramSection, { binding, controller: controllers.getController<IExternalEditorController>(IExternalEditorController) }));

    return { container, controller, open };
}

describe("DiagramSection", () => {
    it("offers to draw while there is no diagram", async () => {
        const { container } = await mountDiagram();

        expect(container.textContent).toContain("No diagram. Click to draw.");
    });

    it("opens the host's diagram editor, and writes the drawing it hands back", async () => {
        const { container, controller, open } = await mountDiagram();

        await act(async () => container.querySelector<HTMLButtonElement>("button.f-external-field")!.click());

        expect(open).toHaveBeenCalledWith(expect.objectContaining({ kind: "diagram" }));
        expect(controller.form.getNarrativePage().getDiagramSection().getContent().getValue()).toEqual(drawing);
    });

    it("writes nothing when the editor is backed out of", async () => {
        const { container, controller } = await mountDiagram(null);

        await act(async () => container.querySelector<HTMLButtonElement>("button.f-external-field")!.click());

        expect(controller.form.getNarrativePage().getDiagramSection().getContent().getValue()).toBeNull();
    });
});
