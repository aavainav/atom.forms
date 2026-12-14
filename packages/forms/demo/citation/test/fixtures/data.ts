import { IDemoCitationChargeData, IDemoCitationData } from "../../src/mapping/demo-citation-data";

/** A value for every charge field, text in capitals as the boxes keep it; `Required<...>` makes a forgotten one fail `yarn test-types`. */
const charge: Required<IDemoCitationChargeData> = {
    chargeCitationNumber: "DC-2026-0001",
    chargeDescription: "SPEEDING",
    chargeFine: 150,
    chargeLocation: "MAIN ST AT 1ST AVE",
    chargeStatute: "DC 1-101",
    chargeViolationDate: "2026-01-31",
    chargeViolationTime: "1342"
};

/** A citation of two violations with every box filled; every value distinct and drawn from its own field, so one written into a neighbouring box shows as a mismatch. */
export const data: Required<IDemoCitationData> = {
    ...charge,
    additionalCharges: [{ ...charge, chargeCitationNumber: "DC-2026-0002", chargeDescription: "RUNNING A RED LIGHT", chargeFine: 125, chargeStatute: "DC 1-121" }],
    courtDate: "2026-03-10",
    courtName: "DEMO MUNICIPAL COURT",
    courtTime: "0830",
    officerBadgeNumber: "4471",
    officerName: "SGT. RIVERA",
    vehicleMake: { value: "FORD", description: "Ford" },
    vehicleModel: { value: "F150", description: "F-150" },
    vehiclePlate: "ABC 123",
    vehiclePlateState: { value: "SC", description: "SOUTH CAROLINA" },
    vehicleYear: 2019,
    violatorAddress: "1 ELM ST",
    violatorCity: "COLUMBIA",
    violatorDateOfBirth: "1990-05-04",
    violatorFirstName: "DANA",
    violatorLastName: "WHITFIELD",
    violatorSex: { value: "F", description: "FEMALE" },
    violatorState: { value: "SC", description: "SOUTH CAROLINA" },
    violatorZipCode: "29201"
};
