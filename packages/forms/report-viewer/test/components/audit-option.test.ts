import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager } from "@forms/core";

import { AuditOption } from "../../src/components/options/audit-option";
import { getPanelController } from "../../src/controllers/panel-controller";
import { fakeForm } from "../fixtures/fake-form";

describe("AuditOption", () => {
    it("opens the history panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(AuditOption, { tooltipPlacement: "bottom", catalogItem: {} as never, controllers, onError: vi.fn(), showModal: vi.fn(), title: "History" }));
        const button = () => container.querySelector<HTMLButtonElement>("#audit-button")!;

        act(() => button().click());
        expect(getPanelController(controllers).open).toBe("audit");

        act(() => button().click());
        expect(getPanelController(controllers).open).toBeUndefined();
    });
});
