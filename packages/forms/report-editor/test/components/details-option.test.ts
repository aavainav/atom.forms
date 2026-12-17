import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { DetailsOption } from "../../src/components/options/details-option";
import { IPanelController } from "../../src/controllers/panel-controller";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

describe("DetailsOption", () => {
    it("opens the details panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DetailsOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Report details" })));
        const button = () => container.querySelector<HTMLButtonElement>("#details-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("details");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });

    it("opens its tooltip where it is told", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(DetailsOption, { tooltipPlacement: "left", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Report details" })));

        expect(container.querySelector("[data-bs-toggle=tooltip]")!.getAttribute("data-bs-placement")).toBe("left");
    });
});
