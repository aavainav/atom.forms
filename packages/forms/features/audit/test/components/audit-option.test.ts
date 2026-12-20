import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPanelController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { AuditOption } from "../../src/components/audit-option";
import { fakeForm } from "../fixtures/fake-form";

describe("AuditOption", () => {
    it("opens the history panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(AuditOption, { title: "History", tooltipPlacement: "bottom" })));
        const button = () => container.querySelector<HTMLButtonElement>("#audit-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("audit");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });
});
