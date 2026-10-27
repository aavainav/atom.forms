import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fakeServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ILayoutController, ControllerManager, ControllerManagerContext, FormLayout, IRuleIssue, RuleIssueCollection } from "@forms/core";

import { ValidateOption } from "../../src/components/options/validate-option";
import { INotificationService } from "../../src/services/notification";
import { IValidationService } from "../../src/services/validation";
import { fakeCatalogItem } from "../fixtures/catalog-item";
import { fakeForm } from "../fixtures/fake-form";

const issue = { field: { name: "firstName" }, message: "Required.", section: {}, severity: 0 } as IRuleIssue;

/** The option over a report laid out as given, its validation and notifications spied on, clicked once. */
function mount(issues: RuleIssueCollection, layout: FormLayout = "paper") {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ getPages: () => [], getPagesFor: () => [] }));
    controllers.getController<ILayoutController>(ILayoutController).setLayout(layout);

    const validate = vi.fn(() => issues);
    const showNotification = vi.fn();
    const services = fakeServices([
        [INotificationService, { showNotification }],
        [IValidationService, { validate }]
    ]);
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ValidateOption, { tooltipPlacement: "bottom", catalogItem: fakeCatalogItem(), onError: vi.fn(), showModal: vi.fn(), title: "Validate" }))));

    act(() => container.querySelector<HTMLElement>("#validate-button")!.click());

    return { controllers, showNotification, validate };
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

    /** Whether the panel opens is the service's to say, from the layout, so it is asked the same way in both. */
    it("validates the same way in the wizard layout, still saying what was found, and stays on the step", () => {
        const { controllers, showNotification, validate } = mount(new RuleIssueCollection([issue]), "wizard");

        expect(validate).toHaveBeenCalledWith(controllers);
        expect(showNotification).toHaveBeenCalledWith({ type: "danger", message: "1 validation issue(s) found." });
        expect(controllers.getController<ILayoutController>(ILayoutController).stepIndex).toBe(0);
    });
});
