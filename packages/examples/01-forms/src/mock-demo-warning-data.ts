import { IDemoWarningData } from "@forms/demo-warning";

/** Mock demo warning records, keyed by `?record=`: `full` fills every box the officer writes, `minimal` only who was warned and why. */
export const mockDemoWarningRecords: Record<string, IDemoWarningData> = {
    full: {
        personFirstName: "Dana",
        personLastName: "Whitfield",
        personDateOfBirth: "1990-05-04",
        personSex: { value: "F", description: "FEMALE" },
        personAddress: "1 Elm St",
        personCity: "Columbia",
        personState: { value: "SC", description: "SOUTH CAROLINA" },
        personZipCode: "29201",
        vehicleYear: 2019,
        vehiclePlate: "ABC 123",
        vehiclePlateState: { value: "SC", description: "SOUTH CAROLINA" },
        stopDate: "2026-01-31",
        stopTime: "1342",
        stopLocation: "Main St at 1st Ave",
        reasonSpeeding: true,
        reasonOther: true,
        reasonOtherSpecify: "Expired tag",
        headerWarningNumber: "W2600001",
        officerName: "Sgt. Rivera",
        officerBadgeNumber: "4471"
    },
    minimal: {
        personFirstName: "Sam",
        personLastName: "Okafor",
        reasonSeatBelt: true
    }
};
