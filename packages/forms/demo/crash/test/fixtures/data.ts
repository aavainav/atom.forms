import {
    IDemoCrashCollisionData,
    IDemoCrashData,
    IDemoCrashNarrativeData,
    IDemoCrashPassengerData,
    IDemoCrashPersonData,
    IDemoCrashUnitData,
    IDemoCrashViolationData
} from "../../src/mapping/demo-crash-data";

/** An empty passenger row, as a person page reports each row it holds. */
export const emptyPassenger: Required<IDemoCrashPassengerData> = {
    dateOfBirth: "", firstName: "", injuryStatus: { value: "", description: "" }, lastName: "", personNumber: "", seatingPosition: "", unitNumber: ""
};

/** A passenger in the first row, numbered as the form numbers them: after their person, in their person's unit. */
export const passenger: Required<IDemoCrashPassengerData> = {
    dateOfBirth: "2012-08-19",
    firstName: "KAI",
    injuryStatus: { value: "C", description: "POSSIBLE INJURY" },
    lastName: "WHITFIELD",
    personNumber: "2",
    seatingPosition: "REAR LEFT",
    unitNumber: "1"
};

/**
 * A value for every field, distinct and drawn from its own field; the numbers are those the form would give, since it writes over any a
 * record brings, and text in capitals, as the boxes keep it (the narrative, free text, as written).
 */
export const person: Required<IDemoCrashPersonData> = {
    passengers: [passenger, emptyPassenger, emptyPassenger],
    personAddress: "1 ELM ST",
    personCity: "COLUMBIA",
    personDateOfBirth: "1990-05-04",
    personFirstName: "DANA",
    personHeaderPersonId: "person-a",
    personHeaderPersonNumber: "1",
    personHeaderUnitId: "unit-a",
    personHeaderUnitNumber: "1",
    personInjuryStatus: { value: "O", description: "NO APPARENT INJURY" },
    personLastName: "WHITFIELD",
    personState: { value: "SC", description: "SOUTH CAROLINA" },
    personZipCode: "29201"
};

/** An empty violation row, as a unit page reports each row it holds. */
export const emptyViolation: Required<IDemoCrashViolationData> = { charge: "", statute: "" };

/** A charge in the first row, written as the demo citation's list words it. */
export const violation: Required<IDemoCrashViolationData> = { charge: "SPEEDING", statute: "DC 1-101" };

export const unit: Required<IDemoCrashUnitData> = {
    unitHeaderUnitId: "unit-a",
    unitHeaderUnitNumber: "1",
    vehicleMake: { value: "FORD", description: "Ford" },
    vehicleModel: { value: "F150", description: "F-150" },
    vehiclePlate: "ABC 123",
    vehiclePlateState: { value: "SC", description: "SOUTH CAROLINA" },
    vehicleYear: 2019,
    violations: [violation, emptyViolation]
};

export const collision: Required<IDemoCrashCollisionData> = {
    collisionCity: "COLUMBIA",
    collisionDate: "2026-01-31",
    collisionLocation: "MAIN ST AT 1ST AVE",
    collisionTime: "1342",
    conditionsLight: { value: "1", description: "DAYLIGHT" },
    conditionsWeather: { value: "3", description: "RAIN" },
    headerReportNumber: "DCR-2026-0001",
    officerBadgeNumber: "4471",
    officerName: "SGT. RIVERA"
};

export const narrative: Required<IDemoCrashNarrativeData> = {
    diagramContent: { image: "data:image/svg+xml,<svg/>", vendor: "sketch-pad" },
    narrativeText: "Unit 1 failed to stop at the light."
};

/** The whole report, a value in every field. */
export const data: Required<IDemoCrashData> = { ...collision, ...narrative, persons: [person], units: [unit] };
