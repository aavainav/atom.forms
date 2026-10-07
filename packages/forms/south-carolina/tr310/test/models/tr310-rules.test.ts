import { describe, expect, it } from "vitest";
import { ControllerManager, IOptionValue, RuleIssueSeverity } from "@forms/core";

import { ITR310Data, ITR310PersonData, ITR310UnitData } from "../../src/mapping/tr310-data";
import { TR310Mapper } from "../../src/mapping/tr310-mapper";
import {
    agencyCodePattern,
    alcoholResultPattern,
    interstatePattern,
    laneNumberPattern,
    postedSpeedPattern,
    streetFirstPattern
} from "../../src/models/tr310-rules";
import { createForm } from "../fixtures/form";

interface IIssue {
    readonly message: string;
    readonly severity: RuleIssueSeverity;
}

/** A coded box's value, as the report holds it. */
function code(value: string): IOptionValue {
    return { value, description: value };
}

/** Populates a new report with the data and validates it, answering each issue by its message and severity. */
async function validate(data: ITR310Data = {}): Promise<Array<IIssue>> {
    const controllers = new ControllerManager();
    controllers.loadForm(await new TR310Mapper().populate(await createForm(), { data }));

    const rules = controllers.getRulesController();
    rules.validate();

    return rules.getIssueCollection().getIssues().map(issue => ({ message: issue.message, severity: issue.severity }));
}

/** Validates a report holding the one person given. */
function validatePerson(person: ITR310PersonData, data: ITR310Data = {}): Promise<Array<IIssue>> {
    return validate({ ...data, persons: [person] });
}

/** Validates a report holding the one unit given. */
function validateUnit(unit: ITR310UnitData, data: ITR310Data = {}): Promise<Array<IIssue>> {
    return validate({ ...data, units: [unit] });
}

function severityOf(issues: Array<IIssue>, message: string): RuleIssueSeverity | undefined {
    return issues.find(issue => issue.message === message)?.severity;
}

function messages(issues: Array<IIssue>): Array<string> {
    return issues.map(issue => issue.message);
}

const privateProperty: ITR310Data = { collisionPrivatePropertyCollision: code("1") };

describe("the TR-310 rules", () => {
    describe("formats", () => {
        /** The report stamps its own time of collision, so a stamp the time rule refused would fail every new report. */
        it("stamps the time of collision in the format its own rule accepts", async () => {
            expect(messages(await validate())).not.toContain("Invalid Time: enter the Time of Collision as military HHmm");
        });

        it("accepts a county agency code or a state agency's, and nothing else", () => {
            expect(agencyCodePattern.test("4001")).toBe(true);
            expect(agencyCodePattern.test("HP08")).toBe(true);
            expect(agencyCodePattern.test("HP09")).toBe(false);
            expect(agencyCodePattern.test("40")).toBe(false);
        });

        it("accepts only the interstates that run through South Carolina", () => {
            expect(interstatePattern.test("0026")).toBe(true);
            expect(interstatePattern.test("95")).toBe(true);
            expect(interstatePattern.test("40")).toBe(false);
        });

        it("accepts a lane number of 00 to 20, or NL", () => {
            expect(laneNumberPattern.test("03")).toBe(true);
            expect(laneNumberPattern.test("NL")).toBe(true);
            expect(laneNumberPattern.test("21")).toBe(false);
        });

        it("accepts a speed limit as it is posted", () => {
            expect(postedSpeedPattern.test("25")).toBe(true);
            expect(postedSpeedPattern.test("45")).toBe(true);
            expect(postedSpeedPattern.test("47")).toBe(false);
        });

        it("accepts a blood alcohol result from 0.000 to 0.999", () => {
            expect(alcoholResultPattern.test(".08")).toBe(true);
            expect(alcoholResultPattern.test("0.123")).toBe(true);
            expect(alcoholResultPattern.test("1.2")).toBe(false);
        });

        it("refuses an address that opens with a PO Box", () => {
            expect(streetFirstPattern.test("12 Main St PO Box 4")).toBe(true);
            expect(streetFirstPattern.test("P.O. Box 4")).toBe(false);
        });
    });

    describe("private property", () => {
        it("asks a roadway collision for its manner and first harmful event", async () => {
            const issues = messages(await validate());

            expect(issues).toContain("Manner of Collision is required");
            expect(issues).toContain("First Harmful Event is required");
        });

        it("asks neither of a private property collision", async () => {
            const issues = messages(await validate(privateProperty));

            expect(issues).not.toContain("Manner of Collision is required");
            expect(issues).not.toContain("First Harmful Event is required");
        });

        it("counts an unknown answer as a roadway", async () => {
            expect(messages(await validate({ collisionPrivatePropertyCollision: code("9") }))).toContain("Manner of Collision is required");
        });
    });

    describe("the dictionary's warnings", () => {
        it("warns of a blank light condition rather than refusing it", async () => {
            expect(severityOf(await validate(), "Light Condition is missing")).toBe(RuleIssueSeverity.warning);
        });

        it("warns of blank work zone detail only once it is work zone related", async () => {
            expect(messages(await validate())).not.toContain("Work Zone Type is missing");
            expect(severityOf(await validate({ workZoneRelated: code("1") }), "Work Zone Type is missing")).toBe(RuleIssueSeverity.warning);
        });
    });

    describe("the route", () => {
        it("asks for a route number for every category but county and outside trafficway", async () => {
            expect(messages(await validate({ routeCategory: "3" }))).toContain("Route Number is required");
            expect(messages(await validate({ routeCategory: "5" }))).not.toContain("Route Number is required");
            expect(messages(await validate({ routeCategory: "9" }))).not.toContain("Route Number is required");
        });

        it("asks for a route name only when there is no route number", async () => {
            expect(messages(await validate())).toContain("Route Name is required");
            expect(messages(await validate({ routeNumber: "0026" }))).not.toContain("Route Name is required");
        });

        it("refuses an interstate route number that does not run through the state", async () => {
            expect(messages(await validate({ routeCategory: "1", routeNumber: "0040" }))).toContain("Route Number not consistent for an Interstate Route");
            expect(messages(await validate({ routeCategory: "4", routeNumber: "0040" }))).not.toContain("Route Number not consistent for an Interstate Route");
        });

        it("asks for the railroad crossing number at a railway grade crossing", async () => {
            expect(messages(await validate({ junctionRelation: code("07") }))).toContain("Railroad Crossing Number is required at a railway grade crossing");
            expect(messages(await validate({ junctionRelation: code("05") }))).not.toContain("Railroad Crossing Number is required at a railway grade crossing");
        });
    });

    describe("a person", () => {
        it("asks a driver for their licence class, and a non-motorist for nothing of a driver's", async () => {
            expect(messages(await validatePerson({ personHeaderPersonType: code("1") }))).toContain("Driver Class is required");
            expect(messages(await validatePerson({ personHeaderPersonType: code("3") }))).not.toContain("Driver Class is required");
        });

        it("asks for an alcohol test status once alcohol is suspected", async () => {
            expect(messages(await validatePerson({ personHeaderPersonType: code("1"), alcoholDrugsSuspectedUse: code("01") }))).toContain("Alcohol Test Status is required for suspected use of Alcohol");
            expect(messages(await validatePerson({ personHeaderPersonType: code("1"), alcoholDrugsSuspectedUse: code("02") }))).not.toContain("Alcohol Test Status is required for suspected use of Alcohol");
        });

        it("requires the gender of a driver with an SC licence, and warns of any other driver's", async () => {
            const licensed = { personHeaderPersonType: code("1"), driverLicenseState: code("SC"), driverLicenseNumber: "123456789" };

            expect(severityOf(await validatePerson(licensed), "Person Gender is required")).toBe(RuleIssueSeverity.error);
            expect(severityOf(await validatePerson({ ...licensed, driverLicenseState: code("NC") }), "Person Gender is missing")).toBe(RuleIssueSeverity.warning);
        });

        it("asks how an injured person was transported", async () => {
            expect(messages(await validatePerson({ injuryStatus: code("2") }))).toContain("Transported to Medical Facility is required");
            expect(messages(await validatePerson({ injuryStatus: code("0") }))).not.toContain("Transported to Medical Facility is required");
        });
    });

    describe("a unit", () => {
        const stayed = { vehicleHitAndRun: code("2") };

        it("requires the year of a motor vehicle that stayed", async () => {
            expect(severityOf(await validateUnit({ ...stayed, unitTypeUnit: code("01") }), "Vehicle Year is required")).toBe(RuleIssueSeverity.error);
        });

        it("only warns of the year of any other unit that stayed", async () => {
            expect(severityOf(await validateUnit({ ...stayed, unitTypeUnit: code("41") }), "Vehicle Year is missing")).toBe(RuleIssueSeverity.warning);
        });

        it("asks nothing of the year of a unit that hit and ran", async () => {
            const issues = messages(await validateUnit({ vehicleHitAndRun: code("1"), unitTypeUnit: code("01") }));

            expect(issues).not.toContain("Vehicle Year is required");
            expect(issues).not.toContain("Vehicle Year is missing");
        });

        it("accepts no occupants only for a parked vehicle", async () => {
            expect(messages(await validateUnit({ vehicleStatus: code("1"), vehicleOccupantCount: 0 }))).toContain("Zero only accepted for a Parked MV");
            expect(messages(await validateUnit({ vehicleStatus: code("2"), vehicleOccupantCount: 0 }))).not.toContain("Zero only accepted for a Parked MV");
        });
    });

    describe("the narrative", () => {
        it("asks for at least 50 characters", async () => {
            expect(messages(await validate({ narrativeText: "Unit 1 rear-ended unit 2." }))).toContain("Minimum characters for the Narrative not met");
            expect(messages(await validate({ narrativeText: "x".repeat(50) }))).not.toContain("Minimum characters for the Narrative not met");
        });

        it("asks for amended or corrected notes on any version after the first", async () => {
            expect(messages(await validate({ headerVersion: "02" }))).toContain("Amend/Correction Notes are required");
            expect(messages(await validate({ headerVersion: "01" }))).not.toContain("Amend/Correction Notes are required");
        });
    });
});
