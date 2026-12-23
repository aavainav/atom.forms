import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPanelController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { DetailsOption } from "../../src/components/details-option";
import { fakeForm } from "../fixtures/fake-form";

describe("DetailsOption", () => {
    it("opens the details panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DetailsOption, { title: "Report details", tooltipPlacement: "bottom" })));
        const button = () => container.querySelector<HTMLButtonElement>("#details-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("details");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });

    it("opens its tooltip where it is told", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DetailsOption, { title: "Report details", tooltipPlacement: "left" })));

        expect(container.querySelector("[data-bs-toggle=tooltip]")!.getAttribute("data-bs-placement")).toBe("left");
    });
});
