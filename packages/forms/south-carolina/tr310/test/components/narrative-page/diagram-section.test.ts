import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ControllerManager, IExternalContent, ISectionBinding } from "@forms/core";

import { DiagramSection } from "../../../src/components/narrative-page/diagram-section";
import { DiagramSectionModel } from "../../../src/models/narrative-page/diagram-section";
import { createForm } from "../../fixtures/form";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const drawing: IExternalContent = { image: "data:image/png;base64,AAAA", vendor: "easy-street-draw" };

const mounted: Array<() => void> = [];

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
    const binding: ISectionBinding<DiagramSectionModel> = { sectionDefinition: page.diagramSection, get: () => section, setValue, update: () => {} };

    const controller = new ControllerManager().getExternalEditorController();
    const open = vi.fn(async () => drawing);
    if (hasEditor) {
        controller.setOpener(open, [{ kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw" }]);
    }

    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    act(() => root.render(createElement(DiagramSection, { binding, controller })));
    mounted.push(() => { act(() => root.unmount()); container.remove(); });

    return { container, open, section, setValue, button: () => container.querySelector("button") };
}

afterEach(() => {
    mounted.splice(0).forEach(unmount => unmount());
});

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
