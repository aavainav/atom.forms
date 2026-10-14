import { describe, expect, it } from "vitest";
import { ControllerManager, RuleIssueSeverity } from "@forms/core";

import { IDemoCitationData } from "../../src/mapping/demo-citation-data";
import { DemoCitationMapper } from "../../src/mapping/demo-citation-mapper";
import { platePattern, zipCodePattern } from "../../src/models/demo-citation-rules";
import { createForm } from "../fixtures/form";

interface IIssue {
    readonly message: string;
    readonly severity: RuleIssueSeverity;
}

/** Populates a new citation with the data and validates it, answering each issue by its message and severity. */
async function validate(data: IDemoCitationData = {}): Promise<Array<IIssue>> {
    const controllers = new ControllerManager();
    controllers.loadForm(await new DemoCitationMapper().populate(await createForm(), { data }));

    const rules = controllers.getRulesController();
    rules.validate();

    return rules.getIssueCollection().getIssues().map(issue => ({ message: issue.message, severity: issue.severity }));
}

const messages = (issues: Array<IIssue>) => issues.map(issue => issue.message);

describe("the demo citation rules", () => {
    it("asks a new citation for who was cited, what for, and by whom", async () => {
        const issues = messages(await validate());

        for (const message of ["Citation # is required", "First Name is required", "Last Name is required", "Location is required", "Statute is required", "Officer is required", "Court is required"]) {
            expect(issues).toContain(message);
        }
    });

    /** The violator is shared by every page, so a missing name is reported once, not once per violation. */
    it("reports a shared box once however many violations there are", async () => {
        const issues = messages(await validate({ additionalCharges: [{}, {}] }));

        expect(issues.filter(message => message === "Last Name is required")).toHaveLength(1);
        expect(issues.filter(message => message === "Statute is required")).toHaveLength(3);
    });

    it("refuses a date of birth before 1900, in the future, or after the violation", async () => {
        expect(messages(await validate({ violatorDateOfBirth: "1899-12-31" }))).toContain("Date of Birth cannot be before 01/01/1900");
        expect(messages(await validate({ violatorDateOfBirth: "2999-01-01" }))).toContain("Date of Birth cannot be in the future");
        expect(messages(await validate({ violatorDateOfBirth: "2026-02-01", chargeViolationDate: "2026-01-31" }))).toContain("Date of Birth is after the violation");
    });

    it("only warns of a court date that is not after today", async () => {
        const issue = (await validate({ courtDate: "2000-01-01" })).find(entry => entry.message === "Court Date should be after today");

        expect(issue?.severity).toBe(RuleIssueSeverity.warning);
    });

    it("takes a zip of five digits or five and four, and a plate of letters, digits, spaces and dashes", () => {
        expect(["29201", "29201-1234"].every(zip => zipCodePattern.test(zip))).toBe(true);
        expect(zipCodePattern.test("2920")).toBe(false);
        expect(platePattern.test("ABC-123 X")).toBe(true);
        expect(platePattern.test("ABC*123")).toBe(false);
    });
});
