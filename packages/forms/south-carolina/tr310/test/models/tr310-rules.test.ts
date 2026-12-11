import { describe, expect, it } from "vitest";
import { IOptionValue, ControllerManager, RuleIssueSeverity } from "@forms/core";

import { ITR310Data, ITR310PassengerData, ITR310PersonData, ITR310UnitData } from "../../src/mapping/tr310-data";
import { TR310Mapper } from "../../src/mapping/tr310-mapper";
import {
    agencyCodePattern,
    alcoholResultPattern,
    coordinatePattern,
    interstatePattern,
    laneNumberPattern,
    postedSpeedPattern,
    streetFirstPattern
} from "../../src/models/tr310-rules";
import { createForm } from "../fixtures/form";

interface IIssue {
    readonly message: string;
    /** The row of a section collection the issue is in; undefined outside a row. */
    readonly sectionOrdinal?: number;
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

    return rules.getIssueCollection().getIssues().map(issue => ({ message: issue.message, sectionOrdinal: issue.sectionOrdinal, severity: issue.severity }));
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

        it("accepts a coordinate of two degrees and 5 to 7 decimals, as the boxes take it", () => {
            expect(coordinatePattern.test("34.00012")).toBe(true);
            expect(coordinatePattern.test("-80.9876543")).toBe(true);
            expect(coordinatePattern.test("34.01")).toBe(false);
            expect(coordinatePattern.test("-80.98765432")).toBe(false);
            expect(coordinatePattern.test("-180.98765")).toBe(false);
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

    describe("the header's dates and times", () => {
        /** Each is a date over a time; the three pairs share their rules, so one pair stands for all. */
        it("asks for the date and the time on their own", async () => {
            const found = messages(await validate());

            expect(found).toContain("Notification Date is required");
            expect(found).toContain("Notification Time is required");
            expect(messages(await validate({ headerOfficerNotifiedDate: "09/01/2020", headerOfficerNotifiedTime: "0741" })))
                .not.toContain("Notification Date is required");
        });

        it("refuses a date in the future", async () => {
            const message = "Arrival Date cannot be a Future Date";

            expect(messages(await validate({ headerOfficerArrivedDate: "01/01/2999" }))).toContain(message);
            expect(messages(await validate({ headerOfficerArrivedDate: "09/01/2020" }))).not.toContain(message);
        });

        it("refuses a time that isn't military HHmm", async () => {
            const message = "Invalid Time: enter the Cleared Time as military HHmm";

            expect(messages(await validate({ headerRoadwayClearedTime: "2575" }))).toContain(message);
            expect(messages(await validate({ headerRoadwayClearedTime: "08:35" }))).toContain(message);
            expect(messages(await validate({ headerRoadwayClearedTime: "0835" }))).not.toContain(message);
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
            const inTransport = { units: [{ vehicleStatus: code("1") }] };

            expect(messages(await validatePerson({ personHeaderPersonType: code("1") }, inTransport))).toContain("Driver Class is required");
            expect(messages(await validatePerson({ personHeaderPersonType: code("3") }, inTransport))).not.toContain("Driver Class is required");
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

    describe("codes that must agree", () => {
        it("refuses a second weather condition after a clear first", async () => {
            const message = "Weather Condition 1 is 01-Clear and Weather Condition 2 not blank";

            expect(messages(await validate({ conditionsWeatherFirst: code("01"), conditionsWeatherSecond: code("02") }))).toContain(message);
            expect(messages(await validate({ conditionsWeatherFirst: code("02"), conditionsWeatherSecond: code("06") }))).not.toContain(message);
        });

        it("requires a disabled vehicle to have been towed as disabled", async () => {
            const message = "Towed inconsistent with Extent of Damage";

            expect(messages(await validateUnit({ vehicleDamageExtent: code("03"), insuranceTowed: code("2") }))).toContain(message);
            expect(messages(await validateUnit({ vehicleDamageExtent: code("03"), insuranceTowed: code("1") }))).not.toContain(message);
            expect(messages(await validateUnit({ vehicleDamageExtent: code("01"), insuranceTowed: code("3") }))).not.toContain(message);
        });

        it("warns of a tow company named for a vehicle that was not towed", async () => {
            expect(severityOf(await validateUnit({ insuranceTowed: code("3"), insuranceTowedBy: "Ace Towing" }), "Towed is No with Towed By not blank")).toBe(RuleIssueSeverity.warning);
        });

        it("warns of an unknown unit not marked hit and run", async () => {
            const message = "Hit & Run Indicator NOT Yes for Vehicle Unit Type of 99-Unknown/Hit&Run";

            expect(severityOf(await validateUnit({ unitTypeUnit: code("99"), vehicleHitAndRun: code("2") }), message)).toBe(RuleIssueSeverity.warning);
            expect(messages(await validateUnit({ unitTypeUnit: code("99"), vehicleHitAndRun: code("1") }))).not.toContain(message);
        });

        it("warns of other pavement markings as a traffic control device", async () => {
            expect(severityOf(await validateUnit({ roadwayTrafficControlDeviceSecond: code("24") }), "24-Other Pavement Markings should only be used if the pavement markings were involved in or related to the collision. Otherwise choose 00-No Controls")).toBe(RuleIssueSeverity.warning);
        });

        it("warns of an emergency use the special function does not bear out", async () => {
            const message = "Special Function and Emergency Vehicle Use do not agree";

            expect(messages(await validateUnit({ unitTypeEmergencyVehicleUse: code("04"), unitTypeSpecialFunction: code("15") }))).toContain(message);
            expect(messages(await validateUnit({ unitTypeEmergencyVehicleUse: code("04"), unitTypeSpecialFunction: code("31") }))).not.toContain(message);
            expect(messages(await validateUnit({ unitTypeEmergencyVehicleUse: code("77"), unitTypeSpecialFunction: code("15") }))).not.toContain(message);
        });

        it("refuses a head injury for a person with no apparent injury", async () => {
            const message = "Head Injury indicated with No Apparent Injury noted";

            expect(messages(await validatePerson({ injuryStatus: code("0"), occupantHeadInjury: code("1") }))).toContain(message);
            expect(messages(await validatePerson({ injuryStatus: code("2"), occupantHeadInjury: code("1") }))).not.toContain(message);
        });

        it("refuses a test type for an alcohol test that was not given", async () => {
            const message = "Alcohol Test Type is not blank for Alcohol Test Not Given";

            expect(messages(await validatePerson({ alcoholDrugsAlcoholTestStatus: code("1"), alcoholDrugsAlcoholTestType: code("2") }))).toContain(message);
            expect(messages(await validatePerson({ alcoholDrugsAlcoholTestStatus: code("2"), alcoholDrugsAlcoholTestType: code("2") }))).not.toContain(message);
        });

        it("refuses an alcohol result unless a test was given", async () => {
            const message = "Alcohol Test Results not blank, but Alcohol Test Status not 2-Test Given";

            expect(messages(await validatePerson({ alcoholDrugsAlcoholTestStatus: code("3"), alcoholDrugsBloodAlcoholContent: ".08" }))).toContain(message);
            expect(messages(await validatePerson({ alcoholDrugsAlcoholTestStatus: code("2"), alcoholDrugsBloodAlcoholContent: ".08" }))).not.toContain(message);
        });
    });

    describe("codes that must not repeat", () => {
        it("refuses the same weather condition twice", async () => {
            expect(messages(await validate({ conditionsWeatherFirst: code("02"), conditionsWeatherSecond: code("02") }))).toContain("Weather Condition 1 and 2 match");
        });

        it("refuses a traffic control device entered twice", async () => {
            expect(messages(await validateUnit({ roadwayTrafficControlDeviceFirst: code("08"), roadwayTrafficControlDeviceThird: code("08") }))).toContain("Traffic Control Device already entered");
        });

        it("refuses a damage area that repeats the initial point of contact", async () => {
            expect(messages(await validateUnit({ damageInitialPointOfContact: code("12"), damageAreaFour: code("12") }))).toContain("Damage Area duplicated");
        });

        it("refuses a driver action entered twice", async () => {
            expect(messages(await validatePerson({ personHeaderPersonType: code("1"), driverActionsFirst: code("01"), driverActionsSecond: code("01") }))).toContain("Driver Action at Time of Crash already entered");
        });
    });

    describe("dates that must stand in order", () => {
        /** The date of birth is on a person page and the collision date on the collision page; the rule reads across them. */
        it("refuses a date of birth after the collision", async () => {
            const message = "Person Date of Birth after Collision Date";

            expect(messages(await validatePerson({ personDateOfBirth: "2026-03-02" }, { collisionDate: "2026-03-01" }))).toContain(message);
            expect(messages(await validatePerson({ personDateOfBirth: "1990-03-02" }, { collisionDate: "2026-03-01" }))).not.toContain(message);
        });
    });

    describe("a person and their unit", () => {
        const driver = code("1");

        it("refuses a person linked to no unit", async () => {
            expect(messages(await validate({ persons: [{ personHeaderUnitId: "unit-gone" }] }))).toContain("Person is not linked to a unit");
        });

        /** A new report opens with its first person already linked to its first unit. */
        it("accepts the first person of a new report as linked", async () => {
            expect(messages(await validate())).not.toContain("Person is not linked to a unit");
        });

        it("refuses two persons linked to the same unit", async () => {
            const issues = messages(await validate({
                persons: [{ personHeaderUnitId: "unit-a" }, { personHeaderUnitId: "unit-a" }],
                units: [{ unitHeaderUnitId: "unit-a" }]
            }));

            expect(issues.filter(message => message === "Another person is linked to this unit")).toHaveLength(2);
        });

        /** The first unit is a car and the second a motorcycle; only the motorcycle's rider is asked, whatever the page order. */
        it("asks for a head injury only of the person whose own unit is a motorcycle", async () => {
            const issues = messages(await validate({
                persons: [{ personHeaderPersonType: driver, personHeaderUnitId: "unit-car" }, { personHeaderPersonType: driver, personHeaderUnitId: "unit-motorcycle" }],
                units: [
                    { unitHeaderUnitId: "unit-car", unitTypeUnit: code("01"), vehicleHitAndRun: code("2") },
                    { unitHeaderUnitId: "unit-motorcycle", unitTypeUnit: code("15"), vehicleHitAndRun: code("2") }
                ]
            }));

            expect(issues.filter(message => message === "Head Injury is required")).toHaveLength(1);
        });

        it("asks nothing of the birth date of a driver whose unit hit and ran", async () => {
            const report = (hitAndRun: string) => validate({
                persons: [{ personHeaderPersonType: driver, personHeaderUnitId: "unit-a" }],
                units: [{ unitHeaderUnitId: "unit-a", vehicleHitAndRun: code(hitAndRun) }]
            });

            expect(messages(await report("1"))).not.toContain("Person's Date of Birth is required");
            expect(messages(await report("2"))).toContain("Person's Date of Birth is required");
        });

        it("asks for a licence only of a driver whose unit was in transport", async () => {
            const report = (status: string) => validate({
                persons: [{ personHeaderPersonType: driver, personHeaderUnitId: "unit-a" }],
                units: [{ unitHeaderUnitId: "unit-a", vehicleStatus: code(status), vehicleHitAndRun: code("2") }]
            });

            expect(messages(await report("2"))).not.toContain("Driver License Number is required for a driver");
            expect(messages(await report("1"))).toContain("Driver License Number is required for a driver");
        });

        it("refuses seat belts for a rider of a motorcycle", async () => {
            const issues = messages(await validate({
                persons: [{ personHeaderPersonType: driver, personHeaderUnitId: "unit-a", occupantRestraintDevice: code("13") }],
                units: [{ unitHeaderUnitId: "unit-a", unitTypeUnit: code("15") }]
            }));

            expect(issues).toContain("Regular Motorcycle and Moped do not have Seat Belts, check Restraint Type or Unit Type");
        });
    });

    describe("passenger, additional passenger and witness rows", () => {
        /** A passenger answered enough to raise nothing of their own: uninjured, seated behind the driver, belted, no air bag. */
        const seated: ITR310PassengerData = {
            airBagDeployment: code("00"), ejection: code("1"), injuryStatus: code("0"), race: "W", restraintDevice: code("13"), seatingLocation: "22", sex: code("F")
        };

        /** An injured passenger with nothing about who they are. */
        const injured: ITR310PassengerData = { ...seated, injuryStatus: code("2") };

        /** Validates a report whose one person carries the passengers given, in a unit holding what is given. */
        const validatePassengers = (passengers: ReadonlyArray<ITR310PassengerData>, unit: ITR310UnitData = {}) => validate({ persons: [{ passengers }], units: [unit] });

        /** The rows an issue with this message was raised on. */
        const rowsOf = (issues: Array<IIssue>, message: string) => issues.filter(issue => issue.message === message).map(issue => issue.sectionOrdinal);

        /** Every message that only a passenger, additional passenger or witness row raises. */
        const rowMessages = [
            "Injury Status is required", "Air Bag Deployment is required", "Ejection Status is required", "Seating Position is missing", "Restraint Device is missing",
            "Unit Number is required", "Type of Person, Witness or Property Owner is required", "Witness/Property Owner Last Name OR Business Name is required"
        ];

        it("raises nothing for rows nobody is in", async () => {
            const issues = messages(await validate({ persons: [{}], additionalPassengers: [], witnesses: [] }));

            // the person page itself owes an Injury Status, so only the rows' own issues are counted
            const rowIssues = (await validate()).filter(issue => issue.sectionOrdinal !== undefined);
            expect(rowIssues).toEqual([]);
            expect(issues.filter(message => rowMessages.includes(message) && message !== "Injury Status is required")).toEqual([]);
        });

        it("holds a filled passenger row to its injury, air bag and ejection, and warns of a missing seat, restraint, sex and race, naming its row", async () => {
            const issues = await validatePassengers([{}, { firstName: "Alice" }]);

            expect(rowsOf(issues, "Injury Status is required")).toContain(1);
            expect(rowsOf(issues, "Air Bag Deployment is required")).toEqual([1]);
            expect(rowsOf(issues, "Ejection Status is required")).toEqual([1]);
            expect(severityOf(issues, "Seating Position is missing")).toBe(RuleIssueSeverity.warning);
            expect(severityOf(issues, "Restraint Device is missing")).toBe(RuleIssueSeverity.warning);
            expect(rowsOf(issues, "Person Gender is missing")).toContain(1);
            expect(rowsOf(issues, "Person Race is missing")).toContain(1);
        });

        it("asks an injured passenger for who they are and where they went", async () => {
            const issues = await validatePassengers([injured]);

            expect(severityOf(issues, "Person's Date of Birth is required")).toBe(RuleIssueSeverity.error);
            expect(severityOf(issues, "Injured Person First Name is required")).toBe(RuleIssueSeverity.error);
            expect(severityOf(issues, "Injured Person Last Name is required")).toBe(RuleIssueSeverity.error);
            expect(severityOf(issues, "Transported to Medical Facility is required")).toBe(RuleIssueSeverity.error);
            for (const part of ["Address", "Address City", "Address State", "Address Zip"]) {
                expect(severityOf(issues, `Injured Person ${part} is missing`)).toBe(RuleIssueSeverity.warning);
            }
        });

        it("asks an uninjured passenger for none of that", async () => {
            const issues = messages(await validatePassengers([seated]));

            expect(issues).not.toContain("Injured Person First Name is required");
            expect(issues).not.toContain("Transported to Medical Facility is required");
        });

        it("refuses a head injury beside no apparent injury, and a passenger in the driver's seat", async () => {
            const issues = messages(await validatePassengers([{ ...seated, headInjury: code("1"), seatingLocation: "1l" }]));

            expect(issues).toContain("Head Injury indicated with No Apparent Injury noted");
            expect(issues).toContain("MV Passenger cannot be in Driver Location");
        });

        it("holds a passenger on a motorcycle to no seat belt and no air bag, and asks about a head injury", async () => {
            const issues = await validatePassengers([{ ...seated, airBagDeployment: code("01"), restraintDevice: code("13") }], { unitTypeUnit: code("15") });

            expect(severityOf(issues, "Regular Motorcycle and Moped do not have Seat Belts, check Restraint Type or Unit Type")).toBe(RuleIssueSeverity.error);
            expect(rowsOf(issues, "Motorcycle or Moped Air Bag Deployment is not 7-Not Applicable")).toEqual([0]);
            expect(rowsOf(issues, "Head Injury is required")).toContain(0);
        });

        it("asks a passenger in a car none of the motorcycle's questions", async () => {
            const issues = await validatePassengers([seated], { unitTypeUnit: code("01") });

            expect(rowsOf(issues, "Regular Motorcycle and Moped do not have Seat Belts, check Restraint Type or Unit Type")).toEqual([]);
            expect(rowsOf(issues, "Head Injury is required")).toEqual([]);
        });

        /** Much about the people in a unit that hit and ran is unknown. */
        it("drops who a passenger is when their unit hit and ran", async () => {
            const issues = await validatePassengers([injured], { vehicleHitAndRun: code("1") });

            expect(rowsOf(issues, "Injured Person First Name is required")).toEqual([]);
            expect(rowsOf(issues, "Person's Date of Birth is required")).toEqual([]);
            expect(rowsOf(issues, "Person Gender is missing")).toEqual([]);
            expect(rowsOf(issues, "Injured Person Address is missing")).toEqual([]);
        });

        it("holds an additional passenger to the same, and to the Unit # the officer types, whatever any unit did", async () => {
            const issues = await validate({ additionalPassengers: [{ ...injured, firstName: "Sam" }], units: [{ vehicleHitAndRun: code("1") }] });

            expect(rowsOf(issues, "Unit Number is required")).toEqual([0]);
            expect(rowsOf(issues, "Injured Person Last Name is required")).toContain(0);
            expect(rowsOf(issues, "Person's Date of Birth is required")).toContain(0);
        });

        describe("a passenger's date of birth", () => {
            const beforeCutoff = "Date of Birth cannot be before 01/01/1900";
            const inFuture = "Date of Birth cannot be a Future Date";
            const afterCollision = "Person Date of Birth after Collision Date";

            /** Validates a report whose passenger and additional passenger rows each hold the dates of birth given, on the collision date given. */
            const validateBirths = (dates: ReadonlyArray<string>, collisionDate = "2026-03-01") => {
                const passengers = dates.map(dateOfBirth => ({ ...seated, dateOfBirth }));

                return validate({ collisionDate, persons: [{ passengers }], additionalPassengers: passengers, units: [{}] });
            };

            /** A row's issue from the passenger and additional passenger rows alike, each on the row it came from. */
            const rowsRaising = (issues: Array<IIssue>, message: string) => rowsOf(issues, message).sort();

            it("refuses one before 01/01/1900, naming its row", async () => {
                const issues = await validateBirths(["1990-01-01", "1899-12-31"]);

                expect(rowsRaising(issues, beforeCutoff)).toEqual([1, 1]);
                expect(severityOf(issues, beforeCutoff)).toBe(RuleIssueSeverity.error);
            });

            it("refuses one in the future", async () => {
                const issues = await validateBirths(["2999-01-01"], "2999-06-01");

                expect(rowsRaising(issues, inFuture)).toEqual([0, 0]);
            });

            /** The collision date is on the collision page; each row reads it from there. */
            it("refuses one after the collision", async () => {
                const issues = await validateBirths(["1990-03-02", "2026-03-02"]);

                expect(rowsRaising(issues, afterCollision)).toEqual([1, 1]);
            });

            it("raises none of these for a date of birth that is in order, or for a row without one", async () => {
                const issues = messages(await validateBirths(["1990-03-02", ""]));

                expect(issues).not.toContain(beforeCutoff);
                expect(issues).not.toContain(inFuture);
                expect(issues).not.toContain(afterCollision);
            });
        });

        it("holds an additional passenger row holding only its Unit # to the passenger rules, since the officer said someone was there", async () => {
            const issues = await validate({ additionalPassengers: [{ unitNumber: "2" }] });

            expect(rowsOf(issues, "Injury Status is required")).toContain(0);
            expect(rowsOf(issues, "Unit Number is required")).toEqual([]);
        });

        it("asks a filled witness row which it is and whose name it is, and takes W or P in either case", async () => {
            const blank = messages(await validate({ witnesses: [{ firstName: "Jo" }] }));
            const typed = messages(await validate({ witnesses: [{ firstName: "Jo", lastName: "Reyes", type: "p" }] }));
            const wrong = messages(await validate({ witnesses: [{ lastName: "Reyes", type: "X" }] }));

            expect(blank).toContain("Type of Person, Witness or Property Owner is required");
            expect(blank).toContain("Witness/Property Owner Last Name OR Business Name is required");
            expect(typed).not.toContain("Type of Person must be W, a witness, or P, a property owner");
            expect(typed).not.toContain("Witness/Property Owner Last Name OR Business Name is required");
            expect(wrong).toContain("Type of Person must be W, a witness, or P, a property owner");
        });
    });
});
