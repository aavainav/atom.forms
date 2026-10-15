import {
    militaryTimePattern,
    DateComparisonRule,
    DateRangeFieldRule,
    LinkedPageRule,
    NumberRangeFieldRule,
    PatternFieldRule,
    RequiredFieldRule,
    RuleCollection,
    RuleIssueSeverity,
    SectionFilledCondition
} from "@forms/core";
import { IDemoCrashFormSchema } from "./demo-crash-schema";

/** What the rules read from a schema, which every edition of the report carries. */
export interface IDemoCrashRuleSchema extends Pick<IDemoCrashFormSchema, "collisionFields" | "narrativeFields" | "officerFields" | "passengersFields" | "passengersSection" | "personFields" | "personHeaderFields" | "personUnitLink"> {
    readonly vehicleFields: Pick<IDemoCrashFormSchema["vehicleFields"], "vehiclePlate" | "vehicleYear">;
}

/** The earliest date of birth the report accepts. */
const earliestDateOfBirth = new Date(Date.UTC(1900, 0, 1));

/** The earliest model year the report accepts. */
const earliestVehicleYear = 1886;

/** Matches the letters, digits, spaces and dashes a plate may hold. */
export const platePattern = /^[A-Za-z0-9 -]*$/;

/** Builds the demo crash report's validation rules: some of every kind, across pages, through the person-to-unit link, and row by row. */
export function createRuleCollection(schema: IDemoCrashRuleSchema): RuleCollection {
    const collision = schema.collisionFields;
    const officer = schema.officerFields;
    const personHeader = schema.personHeaderFields;
    const person = schema.personFields;
    const passengers = schema.passengersFields;
    const vehicle = schema.vehicleFields;
    const narrative = schema.narrativeFields;

    // a passenger row is checked once it holds anyone; its numbers are the form's, so they leave it empty
    const isPassengerFilled = new SectionFilledCondition(schema.passengersSection);

    return new RuleCollection([
        // the collision
        new RequiredFieldRule(collision.collisionDate, "Date is required"),
        DateRangeFieldRule.notInFuture(collision.collisionDate, "Date cannot be in the future"),
        new PatternFieldRule(collision.collisionTime, militaryTimePattern, "Time must be four digits, 0000 to 2359"),
        new RequiredFieldRule(collision.collisionLocation, "Location is required"),
        new RequiredFieldRule(officer.officerName, "Officer is required"),

        // each person, and the unit they are linked to
        LinkedPageRule.linked(schema.personUnitLink, personHeader.personHeaderUnitNumber, "Person is not linked to a unit"),
        LinkedPageRule.unique(schema.personUnitLink, personHeader.personHeaderUnitNumber, "Another person is linked to this unit"),
        new RequiredFieldRule(person.personFirstName, "First Name is required"),
        new RequiredFieldRule(person.personLastName, "Last Name is required"),
        DateRangeFieldRule.notBefore(person.personDateOfBirth, earliestDateOfBirth, "Date of Birth cannot be before 01/01/1900"),
        // the date of birth is on a person page and the collision date on the collision page; the rule reads across them
        DateComparisonRule.notAfter(person.personDateOfBirth, collision.collisionDate, "Date of Birth is after the collision"),
        new RequiredFieldRule(person.personInjuryStatus, "Injury is required"),

        // each passenger row, once it holds anyone
        new RequiredFieldRule(passengers.lastName, "Passenger Last Name is required").when(isPassengerFilled),
        new RequiredFieldRule(passengers.injuryStatus, "Passenger Injury is required").when(isPassengerFilled),
        DateComparisonRule.notAfter(passengers.dateOfBirth, collision.collisionDate, "Passenger Date of Birth is after the collision"),

        // each unit
        new NumberRangeFieldRule(vehicle.vehicleYear, earliestVehicleYear, new Date().getFullYear() + 1, "Year is out of range"),
        new PatternFieldRule(vehicle.vehiclePlate, platePattern, "Plate # may hold only letters, digits, spaces and dashes"),

        // the narrative
        new RequiredFieldRule(narrative.narrativeText, "Narrative is missing", RuleIssueSeverity.warning)
    ]);
}
