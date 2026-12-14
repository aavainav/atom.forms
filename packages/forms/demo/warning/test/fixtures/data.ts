import { IDemoWarningData } from "../../src/mapping/demo-warning-data";

/**
 * A warning with every box filled; every value distinct and drawn from its own field, text in capitals as the boxes keep it, so one written into a
 * neighbouring box shows as a mismatch; `Required<...>` makes a forgotten one fail `yarn test-types`.
 */
export const data: Required<IDemoWarningData> = {
    headerWarningNumber: "W2600001",
    officerBadgeNumber: "4471",
    officerIssuedDate: "2026-01-31",
    officerIssuedTime: "1355",
    officerName: "SGT. RIVERA",
    personAddress: "1 ELM ST",
    personCity: "COLUMBIA",
    personDateOfBirth: "1990-05-04",
    personFirstName: "DANA",
    personLastName: "WHITFIELD",
    personSex: { value: "F", description: "FEMALE" },
    personState: { value: "SC", description: "SOUTH CAROLINA" },
    personZipCode: "29201",
    reasonEquipment: false,
    reasonLaneUse: true,
    reasonOther: true,
    reasonOtherSpecify: "EXPIRED TAG",
    reasonSeatBelt: false,
    reasonSpeeding: true,
    stopDate: "2026-01-30",
    stopLocation: "MAIN ST AT 1ST AVE",
    stopTime: "1342",
    vehicleMake: { value: "FORD", description: "Ford" },
    vehicleModel: { value: "F150", description: "F-150" },
    vehiclePlate: "ABC 123",
    vehiclePlateState: { value: "GA", description: "GEORGIA" },
    vehicleYear: 2019
};
