import { IS438Data } from "@forms/s438";

/** Mock S438 records, keyed by `?citation=`: `full` covers the front page, `minimal` only the violator and violation. */
export const mockCitations: Record<string, IS438Data> = {
    full: {
        violatorCity: "Charleston",
        violatorCommercialDriverLicenseNo: true,
        violatorDateOfBirth: "03/14/1988",
        violatorDriverLicenseClass: { value: "D", description: "VEHICLES NOT EXCEEDING 26,000 LBS. GVW, EXCEPT MOTORCYCLES" },
        violatorDriverLicenseNumber: "104938271",
        violatorDriverLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
        violatorEyeColor: { value: "BRO", description: "BROWN" },
        violatorFirstName: "James",
        violatorHairColor: { value: "BLK", description: "BLACK" },
        violatorHeight: "511",
        violatorLastName: "Whitfield",
        violatorMiddleName: "Robert",
        violatorRace: { value: "W", description: "WHITE" },
        violatorSex: { value: "M", description: "MALE" },
        violatorState: { value: "SC", description: "SOUTH CAROLINA" },
        violatorStreetAddress: "412 Meeting Street",
        violatorWeight: 185,
        violatorZipCode: "29403",

        vehicleAuto: true,
        vehicleLicenseNumber: "SC 4471 KD",
        vehicleLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
        vehicleMake: { value: "TOYT", description: "TOYOTA" },
        vehicleYear: 2021,

        ownerCity: "Charleston",
        ownerFirstName: "James",
        ownerLastName: "Whitfield",
        ownerMiddleName: "Robert",
        ownerState: { value: "SC", description: "SOUTH CAROLINA" },
        ownerStreetAddress: "412 Meeting Street",
        ownerZipCode: "29403",

        courtCity: "Charleston",
        courtDateOfTrial: "10/14/2026",
        courtName: "Charleston Municipal Court",
        courtState: { value: "SC", description: "SOUTH CAROLINA" },
        courtStreetAddress: "180 Lockwood Boulevard",
        courtTimeOfTrial: "0900",
        courtZipCode: "29403",

        violationCourtAppearanceRequiredNo: true,
        violationDescription: "Speeding, 15 mph over posted limit",
        violationScPoints: 4,
        violationSectionNumber: "56-05-1520",
        violationTicketNumber: "20260000012345",
        violationTimeOfViolation: "1432",

        violationLocation: "Meeting Street at Calhoun Street",
        violationLocationCity: "Charleston",
        violationLocationCounty: { value: "10", description: "CHARLESTON" },
        violationLocationLatitude: "32.78745",
        violationLocationLongitude: "-79.93594",

        arrestingOfficerName: "A Vainavicz",
        arrestingOfficerRank: "SGT",
        arrestingOfficerBailDeposited: "150",
        arrestingOfficerSccjaOfficerNumber: "0000-0000"
    },
    minimal: {
        violatorCity: "Charleston",
        violatorDateOfBirth: "03/15/1989",
        violatorFirstName: "Ana",
        violatorLastName: "Delgado",
        violatorSex: { value: "F", description: "FEMALE" },
        violatorState: { value: "SC", description: "SOUTH CAROLINA" },
        violatorStreetAddress: "88 King Street",
        violatorZipCode: "29401",

        violationDescription: "Failure to stop at a stop sign",
        violationSectionNumber: "56-05-2110"
    }
};
