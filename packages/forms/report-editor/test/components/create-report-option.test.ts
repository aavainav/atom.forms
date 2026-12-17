import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { CreateReportOption } from "../../src/components/options/create-report-option";
import { IPanelController } from "../../src/controllers/panel-controller";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeCrashForm } from "../fixtures/fake-form";

describe("CreateReportOption", () => {
    it("opens the citation panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeCrashForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CreateReportOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Start a report for a person" })));
        const button = () => container.querySelector<HTMLButtonElement>("#create-report-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("create-report");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });
});
