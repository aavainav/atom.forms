import { describe, expect, it, vi } from "vitest";
import { IControllerManager, IRuleIssue, FormLayout, RuleIssueCollection } from "@forms/core";

import { ValidationService } from "../../src/services/validation";

const issue = { field: { name: "firstName" }, message: "Required.", section: {}, severity: 0 } as IRuleIssue;

/** Controllers that answer only what validating asks of them, with the rules finding the given issues, laid out as given. */
function fakeControllers(issues: RuleIssueCollection, layout: FormLayout = "paper") {
    const validate = vi.fn();
    const update = vi.fn();
    const controllers = {
        getFormController: () => ({ update }),
        getLayoutController: () => ({ layout }),
        getRulesController: () => ({ getIssueCollection: () => issues, validate })
    } as unknown as IControllerManager;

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

            const form = { validate: vi.fn(() => "validated") };
            expect(update.mock.calls[0][0].update(form)).toBe("validated");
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
