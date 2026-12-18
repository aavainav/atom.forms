import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { mount as mountElement } from "@common/testing";
import { ControllerManager, ControllerManagerContext, FormModel } from "@forms/core";

import ReportIdentity from "../../src/components/status-bar/report-identity";
import { fakeForm } from "../fixtures/fake-form";

/** Mounts the bar's start over a form in a real controller manager, as the report editor's provider holds it. */
function mount(form: FormModel<any> = fakeForm()) {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    const { container } = mountElement(createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ReportIdentity)));

    return { container, text: () => container.textContent ?? "" };
}

describe("ReportIdentity", () => {
    it("sits in a group at the status bar's start", () => {
        expect(mount().container.firstElementChild!.className).toBe("f-status-bar__group");
    });

    it("shows the form's name, its status as a badge, and its edition", () => {
        const { container, text } = mount();

        expect(text()).toContain("Fake Form");
        expect(container.querySelector(".badge.text-bg-secondary")?.textContent).toBe("Draft");
        expect(text()).toContain("Rev. 1.0");
    });

    it("colours the badge by where the report stands", () => {
        expect(mount(fakeForm({ status: "inReview" })).container.querySelector(".badge.text-bg-warning")).not.toBeNull();
    });

    it("shows the report's number when the form has one, and nothing in its place when it does not", () => {
        expect(mount(fakeForm({ getReportNumber: () => "DCR-0042" })).text()).toContain("#DCR-0042");
        expect(mount().container.querySelector(".f-status-bar__number")).toBeNull();
    });
});
