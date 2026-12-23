import { act, createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { createServices, mount as mountElement } from "@common/testing";
import { ServicesContext } from "@common/react";
import { ILayoutController, ControllerManager, ControllerManagerContext, FormLayout, RuleIssueCollection } from "@forms/core";

import { ValidateOption } from "../../src/components/validate-option";
import { IValidationService, ValidationService } from "../../src/services/validation";
import { fakeForm } from "../fixtures/fake-form";
import { issueSaying } from "../fixtures/validation-issues";

const issue = issueSaying("Required.");

/** The option over a report laid out as given, its validation and what it says spied on, clicked once. */
function mount(issues: RuleIssueCollection, layout: FormLayout = "paper") {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm({ getPages: () => [], getPagesFor: () => [] }));
    controllers.getController<ILayoutController>(ILayoutController).setLayout(layout);

    const validationService = new ValidationService();
    // what the rules find is the service's own business, tested there; the option says what it was told
    const validate = vi.spyOn(validationService, "validate").mockReturnValue(issues);
    const onError = vi.fn();
    const onSuccess = vi.fn();
    const services = createServices(registration => registration.registerInstance(IValidationService, validationService));
    const { container } = mountElement(createElement(ServicesContext.Provider, { value: services }, createElement(ControllerManagerContext.Provider, { value: controllers }, createElement(ValidateOption, { tooltipPlacement: "bottom", onError, onSuccess, title: "Validate" }))));

    act(() => container.querySelector<HTMLElement>("#validate-button")!.click());

    return { controllers, onError, onSuccess, validate };
}

describe("ValidateOption", () => {
    it("validates the form its controllers hold when it is clicked", () => {
        const { controllers, validate } = mount(new RuleIssueCollection());

        expect(validate).toHaveBeenCalledWith(controllers);
    });

    it("says nothing was found when the report is clean", () => {
        const { onError, onSuccess } = mount(new RuleIssueCollection());

        expect(onSuccess).toHaveBeenCalledWith("No validation issues found.");
        expect(onError).not.toHaveBeenCalled();
    });

    it("says how many issues were found when it is not", () => {
        const { onError, onSuccess } = mount(new RuleIssueCollection([issue, issue]));

        expect(onError).toHaveBeenCalledWith("2 validation issue(s) found.");
        expect(onSuccess).not.toHaveBeenCalled();
    });

    /** Whether the panel opens is the service's to say, from the layout, so it is asked the same way in both. */
    it("validates the same way in the wizard layout, still saying what was found, and stays on the step", () => {
        const { controllers, onError, validate } = mount(new RuleIssueCollection([issue]), "wizard");

        expect(validate).toHaveBeenCalledWith(controllers);
        expect(onError).toHaveBeenCalledWith("1 validation issue(s) found.");
        expect(controllers.getController<ILayoutController>(ILayoutController).stepIndex).toBe(0);
    });
});
