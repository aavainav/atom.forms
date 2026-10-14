import { describe, expect, it } from "vitest";
import { ControllerManager, RuleIssueSeverity } from "@forms/core";

import { IDemoCrashData } from "../../src/mapping/demo-crash-data";
import { DemoCrashMapper } from "../../src/mapping/demo-crash-mapper";
import { platePattern } from "../../src/models/demo-crash-rules";
import { createForm } from "../fixtures/form";

interface IIssue {
    readonly message: string;
    readonly sectionOrdinal?: number;
    readonly severity: RuleIssueSeverity;
}

/** Populates a new report with the data and validates it, answering each issue by its message, row and severity. */
async function validate(data: IDemoCrashData = {}): Promise<Array<IIssue>> {
    const controllers = new ControllerManager();
    controllers.loadForm(await new DemoCrashMapper().populate(await createForm(), { data }));

    const rules = controllers.getRulesController();
    rules.validate();

    return rules.getIssueCollection().getIssues().map(issue => ({ message: issue.message, sectionOrdinal: issue.sectionOrdinal, severity: issue.severity }));
}

const messages = (issues: Array<IIssue>) => issues.map(issue => issue.message);
const rowsOf = (issues: Array<IIssue>, message: string) => issues.filter(issue => issue.message === message).map(issue => issue.sectionOrdinal);

describe("the demo crash rules", () => {
    it("asks a new report for where it happened, who was involved, and who investigated", async () => {
        const issues = messages(await validate());

        for (const message of ["Location is required", "Officer is required", "First Name is required", "Last Name is required", "Injury is required"]) {
            expect(issues).toContain(message);
        }
    });

    it("only warns of a missing narrative", async () => {
        expect((await validate()).find(issue => issue.message === "Narrative is missing")?.severity).toBe(RuleIssueSeverity.warning);
    });

    describe("a person and their unit", () => {
        /** A new report opens with its first person already linked to its first unit. */
        it("accepts the first person of a new report as linked", async () => {
            expect(messages(await validate())).not.toContain("Person is not linked to a unit");
        });

        it("refuses a person linked to no unit, and two persons linked to one", async () => {
            expect(messages(await validate({ persons: [{ personHeaderUnitId: "unit-gone" }] }))).toContain("Person is not linked to a unit");

            const shared = await validate({ persons: [{ personHeaderUnitId: "unit-a" }, { personHeaderUnitId: "unit-a" }], units: [{ unitHeaderUnitId: "unit-a" }] });
            expect(messages(shared).filter(message => message === "Another person is linked to this unit")).toHaveLength(2);
        });

        /** The date of birth is on a person page and the collision date on the collision page; the rule reads across them. */
        it("refuses a date of birth after the collision", async () => {
            const issues = messages(await validate({ collisionDate: "2026-01-31", persons: [{ personDateOfBirth: "2026-02-01" }] }));

            expect(issues).toContain("Date of Birth is after the collision");
        });
    });

    describe("passenger rows", () => {
        it("raises nothing for rows nobody is in", async () => {
            const issues = await validate();

            expect(issues.filter(issue => issue.sectionOrdinal !== undefined)).toEqual([]);
        });

        it("holds a filled row to its name and injury, naming the row", async () => {
            const issues = await validate({ persons: [{ passengers: [{}, { firstName: "Kai" }] }] });

            expect(rowsOf(issues, "Passenger Last Name is required")).toEqual([1]);
            expect(rowsOf(issues, "Passenger Injury is required")).toEqual([1]);
        });

        it("refuses a passenger born after the collision", async () => {
            const issues = await validate({ collisionDate: "2026-01-31", persons: [{ passengers: [{ lastName: "Whitfield", dateOfBirth: "2026-03-01" }] }] });

            expect(rowsOf(issues, "Passenger Date of Birth is after the collision")).toEqual([0]);
        });
    });

    it("takes a plate of letters, digits, spaces and dashes", () => {
        expect(platePattern.test("ABC-123 X")).toBe(true);
        expect(platePattern.test("ABC*123")).toBe(false);
    });
});
