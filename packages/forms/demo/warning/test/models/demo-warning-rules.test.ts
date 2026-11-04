import { describe, expect, it } from "vitest";
import { ControllerManager } from "@forms/core";

import { IDemoWarningData } from "../../src/mapping/demo-warning-data";
import { DemoWarningMapper } from "../../src/mapping/demo-warning-mapper";
import { platePattern, zipCodePattern } from "../../src/models/demo-warning-rules";
import { createForm } from "../fixtures/form";

/** Populates a new warning with the data and validates it, answering each issue's message. */
async function validate(data: IDemoWarningData = {}): Promise<Array<string>> {
    const controllers = new ControllerManager();
    controllers.loadForm(await new DemoWarningMapper().populate(await createForm(), { data }));

    const rules = controllers.getRulesController();
    rules.validate();

    return rules.getIssueCollection().getIssues().map(issue => issue.message);
}

describe("the demo warning rules", () => {
    it("asks a new warning who was warned, when and where, why, and by whom", async () => {
        const issues = await validate();

        for (const message of ["First Name is required", "Last Name is required", "Date of Birth is required", "Date is required", "Location is required", "Check at least one reason", "Officer is required", "Badge # is required"]) {
            expect(issues).toContain(message);
        }
    });

    /** Reported once, against the first box, rather than marking every box in the group. */
    it("asks for a reason once, and is satisfied by any one of them", async () => {
        expect((await validate()).filter(message => message === "Check at least one reason")).toHaveLength(1);
        expect(await validate({ reasonSeatBelt: true })).not.toContain("Check at least one reason");
    });

    it("asks what the other reason is only once Other is checked", async () => {
        expect(await validate()).not.toContain("Say what the other reason is");
        expect(await validate({ reasonOther: true })).toContain("Say what the other reason is");
        expect(await validate({ reasonOther: true, reasonOtherSpecify: "Expired tag" })).not.toContain("Say what the other reason is");
    });

    it("refuses a date of birth before 1900, in the future, or after the stop", async () => {
        expect(await validate({ personDateOfBirth: "1899-12-31" })).toContain("Date of Birth cannot be before 01/01/1900");
        expect(await validate({ personDateOfBirth: "2999-01-01" })).toContain("Date of Birth cannot be in the future");
        expect(await validate({ personDateOfBirth: "2026-02-01", stopDate: "2026-01-31" })).toContain("Date of Birth is after the stop");
    });

    it("refuses a stop in the future, and a time that is not four digits", async () => {
        expect(await validate({ stopDate: "2999-01-01" })).toContain("Date cannot be in the future");
        expect(await validate({ stopTime: "2460" })).toContain("Time must be four digits, 0000 to 2359");
    });

    it("takes a zip of five digits or five and four, and a plate of letters, digits, spaces and dashes", () => {
        expect(["29201", "29201-1234"].every(zip => zipCodePattern.test(zip))).toBe(true);
        expect(zipCodePattern.test("2920")).toBe(false);
        expect(platePattern.test("ABC-123 X")).toBe(true);
        expect(platePattern.test("ABC*123")).toBe(false);
    });
});
