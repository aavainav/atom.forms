import { IDemoCitationData } from "@forms/demo-citation";

/** Mock demo citation records, keyed by `?record=`: `full` fills every box over two violations, `minimal` only who was cited and what for. */
export const mockDemoCitationRecords: Record<string, IDemoCitationData> = {
    full: {
        violatorFirstName: "Dana",
        violatorLastName: "Whitfield",
        violatorDateOfBirth: "1990-05-04",
        violatorSex: { value: "F", description: "FEMALE" },
        violatorAddress: "1 Elm St",
        violatorCity: "Columbia",
        violatorState: { value: "SC", description: "SOUTH CAROLINA" },
        violatorZipCode: "29201",
        vehicleYear: 2019,
        vehiclePlate: "ABC 123",
        vehiclePlateState: { value: "SC", description: "SOUTH CAROLINA" },
        chargeViolationDate: "2026-01-31",
        chargeViolationTime: "1342",
        chargeLocation: "Main St at 1st Ave",
        chargeStatute: "DC 1-101",
        chargeDescription: "Speeding",
        chargeFine: 150,
        chargeCitationNumber: "DC-2026-0001",
        additionalCharges: [
            { chargeCitationNumber: "DC-2026-0002", chargeViolationDate: "2026-01-31", chargeViolationTime: "1342", chargeLocation: "Main St at 1st Ave", chargeStatute: "DC 1-305", chargeDescription: "Failure to wear a seat belt", chargeFine: 25 }
        ],
        officerName: "Sgt. Rivera",
        officerBadgeNumber: "4471",
        courtName: "Demo Municipal Court",
        courtDate: "2026-03-10",
        courtTime: "0830"
    },
    minimal: {
        violatorFirstName: "Sam",
        violatorLastName: "Okafor",
        chargeStatute: "DC 1-120",
        chargeDescription: "Failure to stop at a stop sign"
    }
};
