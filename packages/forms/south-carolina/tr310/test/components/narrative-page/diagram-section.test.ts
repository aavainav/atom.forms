import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { EventEmitter } from "@common/event-emitter";
import { IExternalEditorController, ControllerManager, IExternalContent, ISectionBinding } from "@forms/core";

import { DiagramSection } from "../../../src/components/narrative-page/diagram-section";
import { DiagramSectionModel } from "../../../src/models/narrative-page/diagram-section";
import { createForm } from "../../fixtures/form";

const drawing: IExternalContent = { image: "data:image/png;base64,AAAA", vendor: "easy-street-draw" };

interface IMountOptions {
    readonly content?: IExternalContent;
    /** Whether the host has a diagram editor. */
    readonly hasEditor?: boolean;
}

/** Binds the diagram section of a real, freshly-built form, recording what is written back. */
async function mount({ content, hasEditor = true }: IMountOptions = {}) {
    const form = await createForm();
    const page = form.getNarrativePage();
    let section = page.getDiagramSection();

    if (content) {
        section = section.set(section.content, section.getContent().setValue(content));
    }

    const setValue = vi.fn();
    const binding: ISectionBinding<DiagramSectionModel> = { onChanged: new EventEmitter<void>("fake-binding:changed").event, sectionDefinition: page.diagramSection, find: () => section, get: () => section, setValue, update: () => {} };

    const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
    const open = vi.fn(async () => drawing);
    if (hasEditor) {
        controller.setOpener(open, [{ kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw" }]);
    }

    const { container } = mountElement(createElement(DiagramSection, { binding, controller }));

    return { container, open, section, setValue, button: () => container.querySelector("button") };
}

describe("DiagramSection", () => {
    it("shows the diagram the editor made", async () => {
        const { container } = await mount({ content: drawing });

        expect(container.querySelector("img")?.getAttribute("src")).toBe(drawing.image);
    });

    it("offers to draw one while there is none", async () => {
        const { button } = await mount();

        expect(button()?.textContent).toBe("No diagram. Click to draw.");
    });

    it("offers nothing when the host has no diagram editor", async () => {
        const { button } = await mount({ hasEditor: false });

        expect(button()).toBeNull();
    });

    /** The audit names the product the diagram was drawn in. */
    it("writes what the editor made, saying which editor made it", async () => {
        const { button, section, setValue } = await mount();

        await act(async () => button()!.click());

        expect(setValue).toHaveBeenCalledWith(section.content, drawing, { kind: "external-edited", vendor: "easy-street-draw" });
    });
});
