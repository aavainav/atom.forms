import { IDemoCrash202610Data } from "@forms/demo-crash";

/** Mock demo crash records, keyed by `?record=`: `full` is a two-vehicle collision with a passenger, `minimal` only where it happened. */
export const mockDemoCrashRecords: Record<string, IDemoCrash202610Data> = {
    full: {
        headerReportNumber: "DCR-2026-0001",
        collisionDate: "2026-01-31",
        collisionTime: "1342",
        collisionLocation: "Main St at 1st Ave",
        collisionCity: "Columbia",
        conditionsLight: { value: "1", description: "DAYLIGHT" },
        conditionsWeather: { value: "3", description: "RAIN" },
        officerName: "Sgt. Rivera",
        officerBadgeNumber: "4471",
        narrativeText: "Unit 2 failed to stop at the light and struck Unit 1 in the intersection.",
        persons: [
            {
                personHeaderUnitId: "demo-unit-1",
                personFirstName: "Dana",
                personLastName: "Whitfield",
                personDateOfBirth: "1990-05-04",
                personAddress: "1 Elm St",
                personCity: "Columbia",
                personState: { value: "SC", description: "SOUTH CAROLINA" },
                personZipCode: "29201",
                personInjuryStatus: { value: "O", description: "NO APPARENT INJURY" },
                passengers: [
                    { firstName: "Kai", lastName: "Whitfield", dateOfBirth: "2012-08-19", seatingPosition: "Rear left", injuryStatus: { value: "C", description: "POSSIBLE INJURY" } }
                ]
            },
            {
                personHeaderUnitId: "demo-unit-2",
                personFirstName: "Sam",
                personLastName: "Okafor",
                personDateOfBirth: "1984-11-02",
                personInjuryStatus: { value: "B", description: "SUSPECTED MINOR INJURY" }
            }
        ],
        units: [
            { unitHeaderUnitId: "demo-unit-1", vehicleYear: 2019, vehiclePlate: "ABC 123", vehiclePlateType: { value: "PC", description: "PASSENGER CAR" }, violations: [{ statute: "DC 1-101", charge: "Speeding" }] },
            { unitHeaderUnitId: "demo-unit-2", vehicleYear: 2016, vehiclePlate: "XYZ 789", vehiclePlateType: { value: "TK", description: "TRUCK" } }
        ]
    },
    minimal: {
        collisionLocation: "Main St at 1st Ave"
    }
};
