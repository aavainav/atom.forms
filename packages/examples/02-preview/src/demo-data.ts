import { formatIsoDate } from "@forms/core";
import { IDemoCitationData } from "@forms/demo-citation";
import { IDemoCrash202610Data } from "@forms/demo-crash";
import { IDemoWarningData } from "@forms/demo-warning";
import { IActor, IReportEditorDataManager } from "@forms/report-editor";

import { createParentAuditStore } from "./parent-audit";

/** The forms the preview can open, by the name each is registered under. */
export type DemoForm = "Demo Citation" | "Demo Crash Report" | "Demo Warning";
/** A record the preview opens on, in its form's own contract. */
export type DemoRecord = IDemoCitationData | IDemoCrash202610Data | IDemoWarningData;

/** Defines what the host holds for one of the forms. */
interface IDemoForm {
    /** Writes the record the form opens on, dated the day given. */
    createRecord: (today: Date) => DemoRecord;
    /** Writes a number the host deals for the form, from the year and how many it has dealt. */
    formatNumber: (year: number, sequence: number) => string;
}

/** How long after the stop the court date falls, in days. */
const daysToCourt = 42;

/** The officer writing the report, whom its audit records and workflow history name. */
export const officer: IActor = { agency: "Demo Police Department", badgeId: "4471", id: "rivera", name: "Rivera", rank: "Sergeant" };

/** What the host holds for each form: the record it opens on, and its numbers, a citation's DC-2026-0001, a crash report's 2600001 and a warning's W2600001. */
const demoForms: Readonly<Record<DemoForm, IDemoForm>> = {
    "Demo Citation": { createRecord: createDemoCitation, formatNumber: (year, sequence) => `DC-${year}-${String(sequence).padStart(4, "0")}` },
    "Demo Crash Report": { createRecord: createDemoCrash, formatNumber: (year, sequence) => `${String(year).slice(-2)}${String(sequence).padStart(5, "0")}` },
    "Demo Warning": { createRecord: createDemoWarning, formatNumber: (year, sequence) => `W${String(year).slice(-2)}${String(sequence).padStart(5, "0")}` }
};

/** The citation the preview opens on, written on the day given: a driver stopped for speeding without a seat belt, due in court six weeks later. Its citation numbers are left to the host's `numbers` store. */
export function createDemoCitation(today: Date): IDemoCitationData {
    const charge = { chargeLocation: "Main St at 1st Ave", chargeViolationDate: formatIsoDate(today), chargeViolationTime: "1342" };

    return {
        ...charge,
        additionalCharges: [{ ...charge, chargeDescription: "Failure to wear a seat belt", chargeFine: 25, chargeStatute: "DC 1-305" }],
        chargeDescription: "Speeding",
        chargeFine: 150,
        chargeStatute: "DC 1-101",
        courtDate: formatIsoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + daysToCourt)),
        courtName: "Demo Municipal Court",
        courtTime: "0830",
        officerBadgeNumber: "4471",
        officerName: "Sgt. Rivera",
        vehiclePlate: "ABC 123",
        vehiclePlateState: { description: "SOUTH CAROLINA", value: "SC" },
        vehicleYear: 2019,
        violatorAddress: "1 Elm St",
        violatorCity: "Columbia",
        violatorDateOfBirth: "1990-05-04",
        violatorFirstName: "Dana",
        violatorLastName: "Whitfield",
        violatorSex: { description: "FEMALE", value: "F" },
        violatorState: { description: "SOUTH CAROLINA", value: "SC" },
        violatorZipCode: "29201"
    };
}

/** The crash report the preview opens on, written on the day given: two cars at a light in the rain, a passenger in the first, and a charge against the second's driver. Its report number is left to the host's `numbers` store. */
export function createDemoCrash(today: Date): IDemoCrash202610Data {
    return {
        collisionCity: "Columbia",
        collisionDate: formatIsoDate(today),
        collisionLocation: "Main St at 1st Ave",
        collisionTime: "1342",
        conditionsLight: { description: "DAYLIGHT", value: "1" },
        conditionsWeather: { description: "RAIN", value: "3" },
        narrativeText: "Unit 2 failed to stop at the light and struck Unit 1 in the intersection.",
        officerBadgeNumber: "4471",
        officerName: "Sgt. Rivera",
        persons: [
            {
                passengers: [{ dateOfBirth: "2012-08-19", firstName: "Kai", injuryStatus: { description: "POSSIBLE INJURY", value: "C" }, lastName: "Whitfield", seatingPosition: "Rear left" }],
                personAddress: "1 Elm St",
                personCity: "Columbia",
                personDateOfBirth: "1990-05-04",
                personFirstName: "Dana",
                personHeaderUnitId: "demo-unit-1",
                personInjuryStatus: { description: "NO APPARENT INJURY", value: "O" },
                personLastName: "Whitfield",
                personState: { description: "SOUTH CAROLINA", value: "SC" },
                personZipCode: "29201"
            },
            { personDateOfBirth: "1984-11-02", personFirstName: "Sam", personHeaderUnitId: "demo-unit-2", personInjuryStatus: { description: "SUSPECTED MINOR INJURY", value: "B" }, personLastName: "Okafor" }
        ],
        units: [
            { unitHeaderUnitId: "demo-unit-1", vehiclePlate: "ABC 123", vehiclePlateType: { description: "PASSENGER CAR", value: "PC" }, vehicleYear: 2019 },
            { unitHeaderUnitId: "demo-unit-2", vehiclePlate: "XYZ 789", vehiclePlateType: { description: "TRUCK", value: "TK" }, vehicleYear: 2016, violations: [{ charge: "Failure to obey a traffic signal", statute: "DC 1-202" }] }
        ]
    };
}

/** The warning the preview opens on, written on the day given: a driver stopped for speeding, with an expired tag. Its warning number is left to the host's `numbers` store. */
export function createDemoWarning(today: Date): IDemoWarningData {
    return {
        officerBadgeNumber: "4471",
        officerName: "Sgt. Rivera",
        personAddress: "1 Elm St",
        personCity: "Columbia",
        personDateOfBirth: "1990-05-04",
        personFirstName: "Dana",
        personLastName: "Whitfield",
        personSex: { description: "FEMALE", value: "F" },
        personState: { description: "SOUTH CAROLINA", value: "SC" },
        personZipCode: "29201",
        reasonOther: true,
        reasonOtherSpecify: "Expired tag",
        reasonSpeeding: true,
        stopDate: formatIsoDate(today),
        stopLocation: "Main St at 1st Ave",
        stopTime: "1342",
        vehiclePlate: "ABC 123",
        vehiclePlateState: { description: "SOUTH CAROLINA", value: "SC" },
        vehicleYear: 2019
    };
}

/** A host that keeps nothing past the page, for the form named: it opens on that form's record written today, starts a new one blank, deals its numbers, takes a save without keeping it, and hands its audit records to the page framing it. Throws for a form the page doesn't set up, naming those it does. */
export function createDemoDataManager(form: DemoForm): IReportEditorDataManager<DemoRecord> {
    // the name comes from code a visitor may have edited, so one the page doesn't hold is said plainly
    if (!Object.hasOwn(demoForms, form)) {
        throw new Error(`"${form}" isn't a form the preview can open: try ${Object.keys(demoForms).map(name => `"${name}"`).join(", ")}.`);
    }

    const { createRecord, formatNumber } = demoForms[form];
    let dealt = 0;

    return {
        // the page framing this one keeps them, as a host's server would: vainavicz.dev's records bot reads them there
        audit: createParentAuditStore(),
        childReports: null,
        comments: null,
        formSettings: null,
        numbers: {
            // one for each box the host numbers as the report opens, and one for each page added
            assign: async () => {
                dealt += 1;
                return formatNumber(new Date().getFullYear(), dealt);
            }
        },
        preferences: null,
        presets: null,
        snapshots: null,
        templates: null,
        record: {
            read: async reason => reason === "open" ? { data: createRecord(new Date()) } : undefined,
            // Save is offered only to a store that writes; the preview lasts as long as its page, so there is nothing to keep
            write: async () => undefined
        }
    };
}
