// @vitest-environment jsdom
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";

import { FControlLabelFontSize, FControlLabelFontWeight, FControlLabelTextColor } from "../../src/components/field-control/field-control";
import FExternalField from "../../src/components/fields/external-field";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { IExternalEditorController, IExternalEditorInfo, OpenExternalEditor } from "../../src/controllers/external-editor-controller";
import { ExternalFieldModel } from "../../src/models/external-field";
import { IExternalContent } from "../../src/models/field";
import { IFMargin } from "../../src/utils/spacing";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";

const easyStreetDraw: IExternalEditorInfo = { kind: "diagram", title: "Easy Street Draw", vendor: "easy-street-draw" };
const crashDesigner: IExternalEditorInfo = { kind: "diagram", title: "Crash Designer", vendor: "crash-designer" };
const drawing: IExternalContent = { image: "data:image/svg+xml,<svg/>", vendor: "easy-street-draw" };

interface IMountOptions {
    readonly content?: IExternalContent;
    readonly editors?: ReadonlyArray<IExternalEditorInfo>;
    readonly hints?: ReadonlyArray<string>;
    readonly isEnabled?: boolean;
    readonly issueSeverity?: RuleIssueSeverity;
    readonly labelFontSize?: FControlLabelFontSize;
    readonly labelFontWeight?: FControlLabelFontWeight;
    readonly labelTextColor?: FControlLabelTextColor;
    readonly margin?: IFMargin;
    readonly open?: OpenExternalEditor;
}

/** Mounts the box over a diagram field, with the host's editors set as the options say. */
function mount(options: IMountOptions = {}) {
    const { editors = [easyStreetDraw], hints = [], isEnabled = true, open = async () => undefined } = options;
    const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
    let field = new ExternalFieldModel({ label: "Diagram", name: "diagram", value: null }).setDisabled("form", !isEnabled).setHints(hints).setIssue(options.issueSeverity === undefined ? undefined : { message: "Draw the collision", severity: options.issueSeverity });

    if (options.content) {
        field = field.setValue(options.content);
    }

    if (editors.length) {
        controller.setOpener(open, editors);
    }

    const onChange = vi.fn();
    const { container } = mountElement(createElement(FExternalField, { controller, field, kind: "diagram", emptyText: "No diagram. Click to draw.", labelFontSize: options.labelFontSize, labelFontWeight: options.labelFontWeight, labelTextColor: options.labelTextColor, margin: options.margin, onChange }));

    return { container, controller, onChange, button: () => container.querySelector("button") };
}

describe("FExternalField", () => {
    it("shows the picture the editor made", () => {
        const { container } = mount({ content: drawing });

        expect(container.querySelector("img")?.getAttribute("src")).toBe(drawing.image);
        expect(container.querySelector("img")?.getAttribute("alt")).toBe("Diagram");
    });

    it("draws its label in the weight and colour it is given", () => {
        const { container } = mount({ labelFontWeight: "bold", labelTextColor: "white" });
        const label = container.querySelector("label")!;

        expect(label.classList.contains("fw-bold")).toBe(true);
        expect(label.classList.contains("f-field-control__label--white")).toBe(true);
    });

    it("draws its label in the size it is given", () => {
        expect(mount({ labelFontSize: "5" }).container.querySelector("label")!.classList.contains("f-field-control__label--size-5")).toBe(true);
        expect(mount().container.querySelector("label")!.className).not.toContain("f-field-control__label--size-");
    });

    it("offers to draw while it is empty and an editor can open it", () => {
        const { button } = mount();

        expect(button()?.textContent).toBe("No diagram. Click to draw.");
    });

    it("offers nothing when the host has no editor of its kind", () => {
        const { button, container } = mount({ editors: [] });

        expect(button()).toBeNull();
        expect(container.textContent).not.toContain("Click to draw");
    });

    it("offers to draw once the host sets its opener, after the box has rendered", () => {
        const { button, controller } = mount({ editors: [] });

        act(() => controller.setOpener(async () => undefined, [easyStreetDraw]));

        expect(button()).not.toBeNull();
    });

    it("opens the editor with what it holds, and writes what comes back", async () => {
        const edited = { ...drawing, image: "data:image/svg+xml,<svg id='edited'/>" };
        const open = vi.fn(async () => edited);
        const { button, onChange } = mount({ content: drawing, open });

        await act(async () => button()!.click());

        expect(open).toHaveBeenCalledWith({ current: drawing, kind: "diagram", title: "Diagram" });
        expect(onChange).toHaveBeenCalledWith(edited);
    });

    it("writes nothing when the editor is backed out of", async () => {
        const { button, onChange } = mount({ open: async () => undefined });

        await act(async () => button()!.click());

        expect(onChange).not.toHaveBeenCalled();
    });

    /** Viewable, reviewable, a locked section and print all disable the field. */
    it("is just the picture while the field is disabled", () => {
        const { button, container } = mount({ content: drawing, isEnabled: false });

        expect(button()).toBeNull();
        expect(container.querySelector("img")).not.toBeNull();
    });

    it("says only the editor that made a drawing can change it, when that one isn't here", () => {
        const { button, container } = mount({ content: drawing, editors: [crashDesigner] });

        expect(button()).toBeNull();
        expect(container.textContent).toContain("Only the editor that made this drawing can change it.");
    });

    it("is marked by the worst issue on its field, whether it can open or not", () => {
        const box = (options: IMountOptions) => mount(options).container.querySelector(".f-external-field")!.classList;

        expect(box({ issueSeverity: RuleIssueSeverity.error }).contains("is-invalid")).toBe(true);
        expect(box({ issueSeverity: RuleIssueSeverity.warning }).contains("is-warning")).toBe(true);
        expect(box({ isEnabled: false, issueSeverity: RuleIssueSeverity.error }).contains("is-invalid")).toBe(true);
        expect(box({}).contains("is-invalid") || box({}).contains("is-warning")).toBe(false);
    });

    it("says its field's issue under the box", () => {
        expect(mount({ issueSeverity: RuleIssueSeverity.error }).container.querySelector(".f-field-control__message--error")!.textContent).toBe("Draw the collision");
    });

    it("says its field's hints under the box", () => {
        expect(mount({ hints: ["Required"] }).container.querySelector(".f-field-control__hint")!.textContent).toBe("Required");
    });

    it("says no hints while its field is closed", () => {
        expect(mount({ hints: ["Required"], isEnabled: false }).container.querySelector(".f-field-control__hint")).toBeNull();
    });

    it("puts its margin around the box, outside its border", () => {
        expect(mount({ margin: { top: 4 } }).container.querySelector<HTMLElement>(".f-field-control")!.style.marginTop).toBe("4px");
    });

    describe("blacked out", () => {
        const field = new ExternalFieldModel({ label: "Diagram", name: "diagram", value: null }).setRedacted(true);

        /** Draws the box over the field given, with an editor that could open it. */
        function render(box: ExternalFieldModel): string {
            const controller = new ControllerManager().getController<IExternalEditorController>(IExternalEditorController);
            controller.setOpener(async () => undefined, [easyStreetDraw]);

            return renderToStaticMarkup(createElement(FExternalField, { controller, field: box, kind: "diagram", onChange: () => {} }));
        }

        it("draws an outline in place of the picture, under its label, and opens nothing", () => {
            const markup = render(field.setValue(drawing));

            expect(markup).toContain("Diagram");
            expect(markup).toContain('class="f-field-control__redaction f-field-control__redaction--outline"');
            expect(markup).not.toContain("<img");
            expect(markup).not.toContain("<button");
        });

        /** Drawn the same as an empty box: no picture, and no note that another editor made it. */
        it("leaves no trace of the drawing", () => {
            expect(render(field.setValue(drawing))).toBe(render(field));
            expect(render(field.setValue({ ...drawing, vendor: "crash-designer" }))).toBe(render(field));
        });

        it("says nothing of its issue or its hints", () => {
            const checked = field.setIssue({ message: "Draw the collision", severity: RuleIssueSeverity.error }).setHints(["Required"]);

            expect(render(checked)).toBe(render(field));
        });
    });
});
