import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ControllerManager, FormLayout, IRuleIssue, RuleIssueCollection } from "@forms/core";

import { ValidateOption } from "../../src/components/options/validate-option";
import { INotificationService } from "../../src/services/notification";
import { IValidationService } from "../../src/services/validation";
import { fakeForm } from "../fixtures/fake-form";

const issue = { field: { name: "firstName" }, message: "Required.", section: {}, severity: 0 } as IRuleIssue;

/** The option over a report laid out as given, its checks and notifications spied on, clicked once. */
function mount(issues: RuleIssueCollection, layout: FormLayout = "paper") {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ getPages: () => [], getPagesFor: () => [] }));
    controllers.getLayoutController().setLayout(layout);

    const check = vi.fn(() => issues);
    const validate = vi.fn(() => issues);
    const showNotification = vi.fn();
    const services = fakeServices([
        [INotificationService, { showNotification }],
        [IValidationService, { check, validate }]
    ]);
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ValidateOption, { tooltipPlacement: "bottom", catalogItem: {} as never, controllers, onError: vi.fn(), showModal: vi.fn(), title: "Validate" })));

    act(() => container.querySelector<HTMLElement>("#validate-button")!.click());

    return { check, controllers, showNotification, validate };
}

describe("ValidateOption", () => {
    it("validates the form its controllers hold when it is clicked", () => {
        const { controllers, validate } = mount(new RuleIssueCollection());

        expect(validate).toHaveBeenCalledWith(controllers);
    });

    it("says nothing was found when the report is clean", () => {
        const { showNotification } = mount(new RuleIssueCollection());

        expect(showNotification).toHaveBeenCalledWith({ type: "success", message: "No validation issues found." });
    });

    it("says how many issues were found when it is not", () => {
        const { showNotification } = mount(new RuleIssueCollection([issue, issue]));

        expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "2 validation issue(s) found." });
    });

    /** The wizard shows what was found under each box on the step, so the panel is left for whoever opens it. */
    it("checks without opening the panel in the wizard layout, still saying what was found, and stays on the step", () => {
        const { check, controllers, showNotification, validate } = mount(new RuleIssueCollection([issue]), "wizard");

        expect(check).toHaveBeenCalledWith(controllers);
        expect(validate).not.toHaveBeenCalled();
        expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "1 validation issue(s) found." });
        expect(controllers.getLayoutController().stepIndex).toBe(0);
    });
});
