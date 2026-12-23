import { describe, expect, it, vi } from "vitest";
import { ILayoutController, IPanelController, ControllerManager, FormLayout, RuleIssueCollection } from "@forms/core";

import { ValidationService } from "../../src/services/validation";
import { fakeForm } from "../fixtures/fake-form";
import { issueSaying } from "../fixtures/validation-issues";

const issue = issueSaying("Required.");

/** Real controllers over a fake form, laid out as given, whose rules find the given issues and whose form updates are watched rather than made. */
function fakeControllers(issues: RuleIssueCollection, layout: FormLayout = "paper") {
    const controllers = new ControllerManager();
    controllers.loadForm(fakeForm());
    // only read, since a real switch to the wizard builds its steps from pages a fake form has not got
    vi.spyOn(controllers.getController<ILayoutController>(ILayoutController), "layout", "get").mockReturnValue(layout);

    const rules = controllers.getRulesController();
    const validate = vi.spyOn(rules, "validate").mockImplementation(() => undefined);
    vi.spyOn(rules, "getIssueCollection").mockReturnValue(issues);
    const update = vi.spyOn(controllers.getFormController(), "update").mockImplementation(() => undefined);
    const panel = controllers.getController<IPanelController>(IPanelController);

    return { controllers, panel, update, validate };
}

describe("ValidationService", () => {
    describe("validate", () => {
        it("runs the rules and answers with what they found", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, validate } = fakeControllers(issues);

            expect(new ValidationService().validate(controllers)).toBe(issues);
            expect(validate).toHaveBeenCalledTimes(1);
        });

        it("opens the validation panel on what the rules found, after running them", () => {
            const { controllers, panel, validate } = fakeControllers(new RuleIssueCollection([issue]));
            const show = vi.spyOn(panel, "show");

            new ValidationService().validate(controllers);

            expect(panel.open).toBe("validation");
            expect(validate.mock.invocationCallOrder[0]).toBeLessThan(show.mock.invocationCallOrder[0]);
        });

        /** The wizard says what was found under each box and on its review. */
        it("opens nothing in the wizard layout, still answering with what was found", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, panel, update } = fakeControllers(issues, "wizard");

            expect(new ValidationService().validate(controllers)).toBe(issues);
            expect(panel.open).toBeUndefined();
            expect(update).toHaveBeenCalledTimes(1);
        });

        it("opens nothing for a clean check", () => {
            const { controllers, panel } = fakeControllers(new RuleIssueCollection());

            new ValidationService().validate(controllers);

            expect(panel.open).toBeUndefined();
        });

        it("marks the failing fields on the form through the form controller", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, update } = fakeControllers(issues);

            new ValidationService().validate(controllers);

            const validated = fakeForm();
            const form = fakeForm({ validate: vi.fn(() => validated) });
            expect(update.mock.calls[0][0].update(form)).toBe(validated);
            expect(form.validate).toHaveBeenCalledWith(issues);
        });
    });

    /** The wizard shows what was found under each box, so a check opens no panel. */
    describe("check", () => {
        it("runs the rules and marks the failing fields, opening nothing", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, panel, update } = fakeControllers(issues);

            expect(new ValidationService().check(controllers)).toBe(issues);
            expect(update).toHaveBeenCalledOnce();
            expect(panel.open).toBeUndefined();
        });
    });
});
