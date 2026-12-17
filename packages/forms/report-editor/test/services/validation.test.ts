import { describe, expect, it, vi } from "vitest";
import { ILayoutController, IRuleIssue, ControllerManager, FormLayout, RuleIssueCollection } from "@forms/core";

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

    return { controllers, update, validate };
}

describe("ValidationService", () => {
    describe("showIssues", () => {
        it("raises the issues for whoever is listening", () => {
            const service = new ValidationService();
            const shown: Array<ReadonlyArray<IRuleIssue>> = [];
            service.onShowIssues(issues => shown.push(issues));

            service.showIssues([issue]);

            expect(shown).toEqual([[issue]]);
        });

        /** Clearing the panel is showing an empty set, so it has to reach subscribers like any other result. */
        it("raises an empty set, which is how the panel is cleared", () => {
            const service = new ValidationService();
            const shown: Array<ReadonlyArray<IRuleIssue>> = [];
            service.onShowIssues(issues => shown.push(issues));

            service.showIssues([]);

            expect(shown).toEqual([[]]);
        });
    });

    describe("validate", () => {
        it("runs the rules and answers with what they found", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, validate } = fakeControllers(issues);

            expect(new ValidationService().validate(controllers)).toBe(issues);
            expect(validate).toHaveBeenCalledTimes(1);
        });

        it("shows what the rules found, after running them", () => {
            const { controllers, validate } = fakeControllers(new RuleIssueCollection([issue]));
            const service = new ValidationService();
            const shown = vi.fn();
            service.onShowIssues(shown);

            service.validate(controllers);

            expect(shown).toHaveBeenCalledWith([issue]);
            expect(validate.mock.invocationCallOrder[0]).toBeLessThan(shown.mock.invocationCallOrder[0]);
        });

        /** The wizard says what was found under each box and on its review. */
        it("shows nothing in the wizard layout, still answering with what was found", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, update } = fakeControllers(issues, "wizard");
            const service = new ValidationService();
            const shown = vi.fn();
            service.onShowIssues(shown);

            expect(service.validate(controllers)).toBe(issues);
            expect(shown).not.toHaveBeenCalled();
            expect(update).toHaveBeenCalledTimes(1);
        });

        it("shows a clean result too, so a panel showing the last one is cleared", () => {
            const { controllers } = fakeControllers(new RuleIssueCollection());
            const service = new ValidationService();
            const shown = vi.fn();
            service.onShowIssues(shown);

            service.validate(controllers);

            expect(shown).toHaveBeenCalledWith([]);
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

    /** The wizard shows what was found under each box, so a check raises nothing for the panel. */
    describe("check", () => {
        it("runs the rules and marks the failing fields, showing nothing", () => {
            const issues = new RuleIssueCollection([issue]);
            const { controllers, update } = fakeControllers(issues);
            const service = new ValidationService();
            const shown = vi.fn();
            service.onShowIssues(shown);

            expect(service.check(controllers)).toBe(issues);
            expect(update).toHaveBeenCalledOnce();
            expect(shown).not.toHaveBeenCalled();
        });
    });
});
