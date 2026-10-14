import {
    militaryTimePattern,
    DateComparisonRule,
    DateRangeFieldRule,
    NumberRangeFieldRule,
    PatternFieldRule,
    RequiredFieldRule,
    RuleCollection,
    RuleIssueSeverity
} from "@forms/core";
import { DemoCitationFormSchema } from "./demo-citation-schema";

/** The earliest date of birth the form accepts. */
const earliestDateOfBirth = new Date(Date.UTC(1900, 0, 1));

/** The earliest model year the form accepts. */
const earliestVehicleYear = 1886;

/** The largest fine the form accepts, well above any traffic penalty but low enough to catch a mistyped amount. */
const maximumFine = 10000;

/** Matches the five digits a zip code is written as, with the optional four digit extension. */
export const zipCodePattern = /^\d{5}(-\d{4})?$/;

/** Matches the letters, digits, spaces and dashes a plate may hold. */
export const platePattern = /^[A-Za-z0-9 -]*$/;

/** Builds the demo citation's validation rules: some of every kind, so a change to how rules run can be seen here first. */
export function createRuleCollection(schema: DemoCitationFormSchema): RuleCollection {
    const header = schema.headerFields;
    const violator = schema.violatorFields;
    const vehicle = schema.vehicleFields;
    const charge = schema.chargeFields;
    const officer = schema.officerFields;
    const court = schema.courtFields;

    return new RuleCollection([
        // header
        new RequiredFieldRule(header.headerCitationNumber, "Citation # is required"),

        // violator, shared by every page, so each is checked once
        new RequiredFieldRule(violator.violatorFirstName, "First Name is required"),
        new RequiredFieldRule(violator.violatorLastName, "Last Name is required"),
        new RequiredFieldRule(violator.violatorDateOfBirth, "Date of Birth is required"),
        DateRangeFieldRule.notBefore(violator.violatorDateOfBirth, earliestDateOfBirth, "Date of Birth cannot be before 01/01/1900"),
        DateRangeFieldRule.notInFuture(violator.violatorDateOfBirth, "Date of Birth cannot be in the future"),
        new PatternFieldRule(violator.violatorZipCode, zipCodePattern, "Zip must be five digits, or five and four"),

        // vehicle
        new NumberRangeFieldRule(vehicle.vehicleYear, earliestVehicleYear, new Date().getFullYear() + 1, "Year is out of range"),
        new PatternFieldRule(vehicle.vehiclePlate, platePattern, "Plate # may hold only letters, digits, spaces and dashes"),

        // charge, one per page, so each page's is checked
        new RequiredFieldRule(charge.chargeViolationDate, "Date is required"),
        new RequiredFieldRule(charge.chargeLocation, "Location is required"),
        new RequiredFieldRule(charge.chargeStatute, "Statute is required"),
        new PatternFieldRule(charge.chargeViolationTime, militaryTimePattern, "Time must be four digits, 0000 to 2359"),
        new NumberRangeFieldRule(charge.chargeFine, 0, maximumFine, "Fine is out of range"),
        // the date of birth is shared and the violation date is the page's own, so this compares each page against the one violator
        DateComparisonRule.notAfter(violator.violatorDateOfBirth, charge.chargeViolationDate, "Date of Birth is after the violation"),

        // officer
        new RequiredFieldRule(officer.officerName, "Officer is required"),
        new RequiredFieldRule(officer.officerBadgeNumber, "Badge # is required"),

        // court, on the notice page
        new RequiredFieldRule(court.courtName, "Court is required"),
        DateRangeFieldRule.inFuture(court.courtDate, "Court Date should be after today", RuleIssueSeverity.warning),
        new PatternFieldRule(court.courtTime, militaryTimePattern, "Court Time must be four digits, 0000 to 2359")
    ]);
}
