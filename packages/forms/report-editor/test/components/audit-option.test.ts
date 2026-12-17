import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager, ControllerManagerContext } from "@forms/core";

import { AuditOption } from "../../src/components/options/audit-option";
import { IPanelController } from "../../src/controllers/panel-controller";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

describe("AuditOption", () => {
    it("opens the history panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(AuditOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "History" })));
        const button = () => container.querySelector<HTMLButtonElement>("#audit-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("audit");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });
});
