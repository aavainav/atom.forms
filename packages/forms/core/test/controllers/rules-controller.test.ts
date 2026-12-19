import { beforeEach, describe, expect, it } from "vitest";

import { ActivityEventArgs } from "../../src/controllers/controller-activity";
import { ControllerManager } from "../../src/controllers/controller-manager";
import { IRulesController } from "../../src/controllers/rules-controller";
import { RuleCollection } from "../../src/validation/rule-collection";
import { RuleIssueSeverity } from "../../src/validation/rule-issue";
import { FieldConditionRule } from "../../src/validation/rules/field-condition-rule";
import { RequiredFieldRule } from "../../src/validation/rules/required-field-rule";
import { Rule } from "../../src/validation/rule";
import { SectionFilledCondition } from "../../src/validation/conditions/section-filled-condition";
import {
    addCitationPage,
    chargeFields,
    chargeSection,
    citationPage,
    createTestForm,
    setFieldValue,
    TestCitationForm,
    violatorFields,
    violatorSection
} from "../fixtures/citation-form";
import { createRowsForm, rowFields, rowsDefinition, setRowValue, titleFields } from "../fixtures/rows-form";

/** Loads the form into a manager and answers its rules controller, holding the given rules in place of the form's own. */
function rulesFor(form: TestCitationForm, rules?: RuleCollection): IRulesController {
    const controllers = new ControllerManager();
    controllers.loadForm(form);

    return controllers.getRulesController(rules);
}

describe("RulesController", () => {
    let form: TestCitationForm;

    beforeEach(async () => {
        form = await createTestForm();
    });

    /** So a report with no issues can be told from one nobody has checked. */
    it("says when the rules last ran, and nothing before they first do", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));
        const before = Date.now();

        expect(controller.checkedAt).toBeUndefined();

        controller.validate();

        expect(controller.checkedAt).toBeGreaterThanOrEqual(before);
    });

    it("forgets when the rules last ran once it is disposed", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

        controller.validate();
        controller.dispose();

        expect(controller.checkedAt).toBeUndefined();
    });

    /** Another report comes into the same manager, which has not been checked yet. */
    it("forgets the issues, what it found on each page and when it checked once it is reset, keeping the rules it was given", () => {
        const rules = new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]);
        const controller = rulesFor(form, rules);

        controller.validate();
        controller.reset();

        expect(controller.getIssueCollection().getIssues()).toHaveLength(0);
        expect(controller.pageChecks.size).toBe(0);
        expect(controller.checkedAt).toBeUndefined();
        expect(controller.ruleCollection).toBe(rules);
    });

    it("reports an issue for a field left empty", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

        controller.validate();

        const issues = controller.getIssueCollection().getIssues();

        expect(issues).toHaveLength(1);
        expect(issues[0].message).toBe("This field is required.");
        expect(issues[0].field.name).toBe("first-name");
    });

    it("reports nothing once the field holds a value", () => {
        const controller = rulesFor(
            setFieldValue(form, violatorSection, violatorFields.firstName, "Dana"),
            new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

        controller.validate();

        expect(controller.getIssueCollection().getIssues()).toHaveLength(0);
    });

    /** A shared rule runs once, or a required violator name would be reported once per violation. */
    it("evaluates a shared rule once for the form and a per-page rule once per page", async () => {
        const controller = rulesFor(
            await addCitationPage(form),
            new RuleCollection([
                new RequiredFieldRule(violatorFields.driverLicenseNumber),
                new RequiredFieldRule(chargeFields.offenseDescription)
            ]));

        controller.validate();

        const issues = controller.getIssueCollection().getIssues();

        expect(issues).toHaveLength(3);
        expect(issues.filter(issue => issue.field.name === "driver-license-number")).toHaveLength(1);
        expect(issues.filter(issue => issue.field.name === "offense-description")).toHaveLength(2);
    });

    it("reports a per-page rule only for the pages that break it", async () => {
        let twoPages = await addCitationPage(form);
        twoPages = setFieldValue(twoPages, chargeSection, chargeFields.offenseDescription, "Speeding", 0);

        const controller = rulesFor(twoPages, new RuleCollection([new RequiredFieldRule(chargeFields.offenseDescription)]));

        controller.validate();

        expect(controller.getIssueCollection().getIssues()).toHaveLength(1);
    });

    it("raises onChanged when it validates", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));
        let raised = 0;
        controller.onChanged(() => { raised += 1; });

        controller.validate();

        expect(raised).toBe(1);
    });

    it("reports each validation, with how many issues it found and the fields they are on, each once", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(form);
        const reported: Array<ActivityEventArgs> = [];
        controllers.onActivity(args => reported.push(args));
        const controller = controllers.getRulesController(new RuleCollection([new RequiredFieldRule(violatorFields.firstName), new RequiredFieldRule(violatorFields.dateOfBirth)]));

        controller.validate();

        expect(reported).toEqual([{ activity: { kind: "validated", issueCount: 2, fields: [violatorFields.firstName.name, violatorFields.dateOfBirth.name] } }]);
    });

    it("reports nothing when its rules are set, since no validation ran", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(form);
        const reported: Array<ActivityEventArgs> = [];
        controllers.onActivity(args => reported.push(args));

        controllers.getRulesController(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

        expect(reported).toEqual([]);
    });

    it("throws for a rule type that was never registered", () => {
        expect(() => rulesFor(form).getTypeByName("NoSuchRule")).toThrowError(/not found in the registry/);
    });

    it("adds a rule collection to the rules it already holds", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

        controller.addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.dateOfBirth)]));

        expect(controller.getRuleCollection().getRules()).toHaveLength(2);
    });

    it("raises onChanged once when rules are added to it", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));
        let raised = 0;
        controller.onChanged(() => { raised += 1; });

        controller.addRuleCollection(new RuleCollection([new RequiredFieldRule(violatorFields.dateOfBirth)]));

        expect(raised).toBe(1);
    });

    /** The form model is replaced on every edit, so a rules controller holding the one it started with would validate a stale form. */
    it("validates the form as it stands after an edit rather than the one it was created with", () => {
        const controllers = new ControllerManager();
        controllers.loadForm(form);
        const controller = controllers.getRulesController(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

        controllers.getFormController().setForm(setFieldValue(form, violatorSection, violatorFields.firstName, "Dana"));
        controller.validate();

        expect(controller.form).toBe(controllers.getFormController().form);
        expect(controller.getIssueCollection().getIssues()).toHaveLength(0);
    });

    it("clears its issues when disposed", () => {
        const controller = rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));
        controller.validate();

        controller.dispose();

        expect(controller.getIssueCollection().getIssues()).toHaveLength(0);
    });

    /** So each page's tab can say what the last check found there. */
    describe("what the last check found on each page", () => {
        it("holds nothing before the rules first run", () => {
            expect(rulesFor(form, new RuleCollection([new RequiredFieldRule(violatorFields.firstName)])).pageChecks.size).toBe(0);
        });

        it("counts each page's errors and warnings", async () => {
            const controller = rulesFor(
                setFieldValue(await addCitationPage(form), chargeSection, chargeFields.offenseDescription, "Speeding", 0),
                new RuleCollection([
                    new RequiredFieldRule(chargeFields.offenseDescription),
                    new RequiredFieldRule(chargeFields.offenseCode, undefined, RuleIssueSeverity.warning)
                ]));

            controller.validate();

            const [first, second] = controller.form.getPages().map(page => page.id!);
            expect(controller.pageChecks.get(first)).toEqual({ errorCount: 0, warningCount: 1 });
            expect(controller.pageChecks.get(second)).toEqual({ errorCount: 1, warningCount: 1 });
        });

        /** A shared section reads the same on every page, so its issue is the first page's alone. */
        it("counts a shared rule's issue on the first page only, and nothing on a page that passes", async () => {
            const controller = rulesFor(await addCitationPage(form), new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

            controller.validate();

            const [first, second] = controller.form.getPages().map(page => page.id!);
            expect(controller.pageChecks.get(first)).toEqual({ errorCount: 1, warningCount: 0 });
            expect(controller.pageChecks.get(second)).toEqual({ errorCount: 0, warningCount: 0 });
        });

        it("has nothing for a page added since the check", async () => {
            const controllers = new ControllerManager();
            controllers.loadForm(form);
            const controller = controllers.getRulesController(new RuleCollection([new RequiredFieldRule(violatorFields.firstName)]));

            controller.validate();
            const [added] = await controllers.getFormController().addPage(citationPage);

            expect(controller.pageChecks.has(added)).toBe(false);
            expect(controller.pageChecks.size).toBe(1);
        });
    });

    describe("a section collection's rows", () => {
        /** Validates a rows form, whose second row names Bea, against the rules given. */
        async function validateRows(...rules: Array<Rule>) {
            const controllers = new ControllerManager();
            controllers.loadForm(setRowValue(await createRowsForm(), 1, rowFields.name, "Bea"));
            const controller = controllers.getRulesController(new RuleCollection(rules));

            controller.validate();

            return controller.getIssueCollection().getIssues();
        }

        it("checks a row rule against each row in turn, saying which row each issue is in", async () => {
            const issues = await validateRows(new RequiredFieldRule(rowFields.name));

            expect(issues.map(issue => issue.sectionOrdinal)).toEqual([0, 2]);
        });

        it("leaves an empty row alone when the rule is gated on the row being filled", async () => {
            const issues = await validateRows(new RequiredFieldRule(rowFields.seat).when(new SectionFilledCondition(rowsDefinition)));

            expect(issues.map(issue => issue.sectionOrdinal)).toEqual([1]);
        });

        /** A field condition rule binds one field, as a field rule does, though it is not one. */
        it("checks a field condition rule against each row too, saying which row it is in", async () => {
            const issues = await validateRows(FieldConditionRule.blank(rowFields.name));

            expect(issues.map(issue => issue.sectionOrdinal)).toEqual([1]);
        });

        it("still checks a rule on an ordinary section once, in no row", async () => {
            const issues = await validateRows(new RequiredFieldRule(titleFields.title));

            expect(issues).toHaveLength(1);
            expect(issues[0].sectionOrdinal).toBeUndefined();
        });
    });
});
