import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPanelController, ControllerManager, ControllerManagerContext, TooltipPlacement } from "@forms/core";

import { RecordsOption } from "../../../src/demos/dropzone/records-option";

/** Mounts the option over a report's controllers, its tooltip opening where told. */
function mount(tooltipPlacement: TooltipPlacement = "bottom") {
    const controllers = new ControllerManager();
    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(RecordsOption, { title: "Records", tooltipPlacement })));

    return { button: (): HTMLButtonElement => container.querySelector<HTMLButtonElement>("#records-button")!, container, panel: controllers.getController<IPanelController>(IPanelController) };
}

describe("RecordsOption", () => {
    it("opens the records panel, and closes it again", () => {
        const { button, panel } = mount();

        act(() => button().click());
        expect(panel.open).toBe("records");

        act(() => button().click());
        expect(panel.open).toBeUndefined();
    });

    it("opens its tooltip where it is told", () => {
        expect(mount("left").container.querySelector("[data-bs-toggle=tooltip]")!.getAttribute("data-bs-placement")).toBe("left");
    });
});
