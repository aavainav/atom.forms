import { act, createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { IPanelController, ControllerManager, ControllerManagerContext } from "@forms/core";

import { CreateReportOption } from "../../src/components/create-report-option";
import { fakeCrashForm } from "../fixtures/fake-form";

describe("CreateReportOption", () => {
    it("opens the citation panel, and closes it again", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(fakeCrashForm());
        const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(CreateReportOption, { title: "Start a report for a person", tooltipPlacement: "bottom" })));
        const button = () => container.querySelector<HTMLButtonElement>("#create-report-button")!;

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBe("create-report");

        act(() => button().click());
        expect(controllers.getController<IPanelController>(IPanelController).open).toBeUndefined();
    });
});
