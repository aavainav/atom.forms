// @vitest-environment jsdom
import { act, createElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";

import FForm from "../../src/components/form/form";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { ControllerManagerContext } from "../../src/hooks/use-controller-manager";
import { FormMode } from "../../src/models/form";
import { createTestForm } from "../fixtures/citation-form";

/** Mounts the form's wrapper over a real form in the given mode, inside a real controller manager. */
async function mount(id: string | undefined, mode: FormMode = "editable", children?: ReactNode) {
    const controllers = new ControllerManager();
    controllers.loadForm((await createTestForm()).setMode(mode));

    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(FForm, { id }, children)));
    const root = (): HTMLElement => container.firstElementChild as HTMLElement;

    return { controllers, root };
}

describe("FForm", () => {
    it("is identified by the report's id", async () => {
        expect((await mount("form-1")).root().id).toBe("form-1");
    });

    it("carries no id for a report never saved", async () => {
        expect((await mount(undefined)).root().hasAttribute("id")).toBe(false);
    });

    it("fills the width, and what is left of the height of the column it sits in", async () => {
        expect((await mount("form-1")).root().className).toContain("f-form container-fluid flex-grow-1");
    });

    it("stacks its children in a column that centres them safely", async () => {
        const { root } = await mount("form-1", "editable", createElement("p", undefined, "Page"));

        expect(root().innerHTML).toBe('<div class="f-form__body"><p>Page</p></div>');
    });

    /** Its closed boxes are shaded then; a viewable report is closed throughout and keeps its paper look. */
    it("says the report is being edited, and only then", async () => {
        expect((await mount("form-1", "editable")).root().classList.contains("f-form--editable")).toBe(true);
        expect((await mount("form-1", "viewable")).root().classList.contains("f-form--editable")).toBe(false);
        expect((await mount("form-1", "reviewable")).root().classList.contains("f-form--editable")).toBe(false);
    });

    it("stops saying so once the report is closed to editing", async () => {
        const { controllers, root } = await mount("form-1");

        act(() => controllers.getFormController().update({ update: form => form.setMode("viewable") }));

        expect(root().classList.contains("f-form--editable")).toBe(false);
    });
});
