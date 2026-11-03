import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { CreateCitationOption } from "../../src/components/options/create-citation-option";
import { IPanelController } from "../../src/controllers/panel-controller";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeCrashForm } from "../fixtures/fake-form";

describe("CreateCitationOption", () => {
    it("opens the citation panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeCrashForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CreateCitationOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Create citation" })));
        const button = () => container.querySelector<HTMLButtonElement>("#create-citation-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("citation");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });
});
