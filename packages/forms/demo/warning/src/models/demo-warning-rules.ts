import {
    militaryTimePattern,
    ComparisonOperator,
    DateComparisonRule,
    DateRangeFieldRule,
    FieldValueCondition,
    NumberRangeFieldRule,
    PatternFieldRule,
    RequiredFieldRule,
    RequiredSelectionRule,
    RuleCollection
} from "@forms/core";
import { DemoWarningFormSchema } from "./demo-warning-schema";

/** The earliest date of birth the form accepts. */
const earliestDateOfBirth = new Date(Date.UTC(1900, 0, 1));

/** The earliest model year the form accepts. */
const earliestVehicleYear = 1886;

/** Matches the five digits a zip code is written as, with the optional four digit extension. */
export const zipCodePattern = /^\d{5}(-\d{4})?$/;

/** Matches the letters, digits, spaces and dashes a plate may hold. */
export const platePattern = /^[A-Za-z0-9 -]*$/;

/** Builds the demo warning's validation rules: some of every kind a warning needs, so a change to how rules run can be seen here first. */
export function createRuleCollection(schema: DemoWarningFormSchema): RuleCollection {
    const person = schema.personFields;
    const vehicle = schema.vehicleFields;
    const stop = schema.stopFields;
    const reason = schema.reasonFields;
    const officer = schema.officerFields;

    /** The reasons for the stop, at least one of which is checked. */
    const reasons = [reason.reasonSpeeding, reason.reasonLaneUse, reason.reasonEquipment, reason.reasonSeatBelt, reason.reasonOther];

    return new RuleCollection([
        // person
        new RequiredFieldRule(person.personFirstName, "First Name is required"),
        new RequiredFieldRule(person.personLastName, "Last Name is required"),
        new RequiredFieldRule(person.personDateOfBirth, "Date of Birth is required"),
        DateRangeFieldRule.notBefore(person.personDateOfBirth, earliestDateOfBirth, "Date of Birth cannot be before 01/01/1900"),
        DateRangeFieldRule.notInFuture(person.personDateOfBirth, "Date of Birth cannot be in the future"),
        new PatternFieldRule(person.personZipCode, zipCodePattern, "Zip must be five digits, or five and four"),

        // vehicle
        new NumberRangeFieldRule(vehicle.vehicleYear, earliestVehicleYear, new Date().getFullYear() + 1, "Year is out of range"),
        new PatternFieldRule(vehicle.vehiclePlate, platePattern, "Plate # may hold only letters, digits, spaces and dashes"),

        // stop
        new RequiredFieldRule(stop.stopDate, "Date is required"),
        DateRangeFieldRule.notInFuture(stop.stopDate, "Date cannot be in the future"),
        new PatternFieldRule(stop.stopTime, militaryTimePattern, "Time must be four digits, 0000 to 2359"),
        new RequiredFieldRule(stop.stopLocation, "Location is required"),
        DateComparisonRule.notAfter(person.personDateOfBirth, stop.stopDate, "Date of Birth is after the stop"),

        // reason: reported once, against the first box, so an unanswered group doesn't mark every box
        new RequiredSelectionRule(reason.reasonSpeeding, reasons, "Check at least one reason"),
        new RequiredFieldRule(reason.reasonOtherSpecify, "Say what the other reason is")
            .when(new FieldValueCondition(reason.reasonOther, ComparisonOperator.equals, true)),

        // officer
        new RequiredFieldRule(officer.officerName, "Officer is required"),
        new RequiredFieldRule(officer.officerBadgeNumber, "Badge # is required")
    ]);
}
