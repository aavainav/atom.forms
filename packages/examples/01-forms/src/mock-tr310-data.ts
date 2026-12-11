import { ITR310Data } from "@forms/tr310";

/** The diagram of the full record: unit 2 running into the back of unit 1 at the signal, drawn as a sketch pad would leave it. */
const fullDiagram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160">`
    + `<rect width="320" height="160" fill="#fff"/>`
    + `<rect x="0" y="50" width="320" height="60" fill="#e9ecef"/>`
    + `<line x1="0" y1="80" x2="320" y2="80" stroke="#adb5bd" stroke-dasharray="10 8"/>`
    + `<rect x="170" y="86" width="44" height="20" rx="3" fill="none" stroke="#212529" stroke-width="2"/>`
    + `<text x="192" y="100" font-size="11" text-anchor="middle">1</text>`
    + `<rect x="118" y="86" width="48" height="20" rx="3" fill="none" stroke="#212529" stroke-width="2"/>`
    + `<text x="142" y="100" font-size="11" text-anchor="middle">2</text>`
    + `<path d="M60 96 H110" stroke="#212529" stroke-width="2" marker-end="url(#a)"/>`
    + `<defs><marker id="a" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z"/></marker></defs>`
    + `<text x="160" y="140" font-size="11" text-anchor="middle">Gervais St, eastbound</text>`
    + `</svg>`;

/** Mock TR-310 records, keyed by `?record=`: `full` is a two-unit collision with three people, `minimal` one of each; dates are `YYYY-MM-DD`. */
export const mockTR310Records: Record<string, ITR310Data> = {
    full: {
        headerPageNumber: "1",
        headerPageCount: "4",
        headerVersion: "1",
        headerUnitCount: 2,
        headerCrashReportNumber: "2601947",
        headerOfficerNotifiedDate: "09/01/2026",
        headerOfficerNotifiedTime: "0741",
        headerOfficerArrivedDate: "09/01/2026",
        headerOfficerArrivedTime: "0752",
        headerRoadwayClearedDate: "09/01/2026",
        headerRoadwayClearedTime: "0835",

        collisionDate: "2026-09-01",
        collisionTime: "0737",
        collisionCounty: { value: "40", description: "RICHLAND" },
        collisionCityOrTown: "Columbia",
        collisionSecondaryCrash: { value: "2", description: "NO" },
        collisionPrivatePropertyCollision: { value: "2", description: "NO" },
        collisionTotalDamageOverThreshold: { value: "1", description: "YES" },
        collisionPicturesTaken: true,

        routeCategory: "US",
        routeNumber: "1",
        routeName: "Gervais St",
        routeLaneNumber: "2",
        routeLaneCount: "4",
        routeDistanceOffsetFeet: "220",
        routeDirection: "E",

        baseIntersectionCategory: "SC",
        baseIntersectionRouteNumber: "12",
        baseIntersectionRouteName: "Assembly St",

        secondIntersectionCategory: "SC",
        secondIntersectionRouteNumber: "48",
        secondIntersectionRouteName: "Main St",

        coordinatesLatitude: "34.00071",
        coordinatesLongitude: "-81.03481",

        trafficwayDirection: { value: "02", description: "TWO WAY" },
        trafficwayDivided: { value: "01", description: "NOT DIVIDED" },

        barrierType: { value: "00", description: "NO BARRIER" },
        barrierIntersectionType: { value: "04", description: "FOUR LEG INTERSECTION" },

        conditionsLight: { value: "01", description: "DAYLIGHT" },
        conditionsWeatherFirst: { value: "02", description: "RAIN" },
        conditionsWeatherSecond: { value: "03", description: "CLOUDY" },
        conditionsRoadSurface: { value: "02", description: "WET" },
        conditionsMannerOfCollision: { value: "20", description: "FRONT TO REAR" },

        harmfulEventFirst: { value: "22", description: "MOVING MOTOR VEHICLE" },
        harmfulEventLocation: { value: "05", description: "ROADWAY" },

        junctionRelation: { value: "05", description: "INTERSECTION OR RELATED" },
        junctionContributingFactorFirst: { value: "13", description: "ROAD SURFACE CONDITION (I.E. WET)" },
        junctionSchoolBusRelated: { value: "3", description: "NO" },

        workZoneRelated: { value: "2", description: "NO" },

        witnesses: [
            {
                type: "W",
                firstName: "Dana",
                middleInitial: "L",
                lastName: "Ferrell",
                address: "118 Blossom St",
                city: "Columbia",
                state: { value: "SC", description: "SOUTH CAROLINA" },
                zipCode: "29201",
                telephone: "803-555-0141"
            },
            {
                type: "P",
                firstName: "Marcus",
                lastName: "Oyelaran",
                address: "1400 Gervais St",
                city: "Columbia",
                state: { value: "SC", description: "SOUTH CAROLINA" },
                zipCode: "29201",
                propertyDamageAmount: "850",
                propertyDamageDescription: "Wrought iron fence, approx 12 ft"
            }
        ],

        collisionOfficerName: "A Vainavicz",
        collisionOfficerRank: "SGT",
        collisionOfficerCjaNumber: "0000",
        collisionOfficerJurisdiction: "0004",
        collisionOfficerInternalAgency: "2026-001947",

        narrativeHeaderInternalAgencyCode: "0004",
        narrativeHeaderCrashReportNumber: "2601947",
        narrativeText: "Unit 1 was stopped at the signal on Gervais St facing east when Unit 2, travelling east behind it, "
            + "failed to slow for the wet surface and struck Unit 1 in the rear. The passenger of Unit 1 complained of neck pain "
            + "and was transported by EMS. Unit 2 was disabled and towed from the scene.",
        narrativeOfficerName: "A Vainavicz",
        narrativeOfficerRank: "SGT",
        narrativeOfficerCjaNumber: "0000",

        diagramContent: { image: `data:image/svg+xml,${encodeURIComponent(fullDiagram)}`, vendor: "sandbox-pencil" },

        persons: [
            {
                personHeaderPersonNumber: "1",
                personHeaderUnitId: "unit-1",
                personHeaderUnitNumber: "1",
                personHeaderPersonType: { value: "1", description: "MV DRIVER" },
                personHeaderCrashReportNumber: "2601947",

                personFirstName: "James",
                personMiddleName: "R",
                personLastName: "Whitfield",
                personPhoneNumber: "803-555-0118",
                personContributedTo: { value: "2", description: "NO" },
                personDateOfBirth: "1988-03-14",
                personAddress: "902 Rosewood Dr",
                personCity: "Columbia",
                personState: { value: "SC", description: "SOUTH CAROLINA" },
                personZipCode: "29205",
                personSex: { value: "M", description: "MALE" },
                personRace: "W",

                driverLicenseNumber: "104938271",
                driverLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
                driverLicenseClass: "D",
                driverLicenseJurisdiction: { value: "1", description: "US STATE" },

                driverActionsDistraction: { value: "00", description: "NOT DISTRACTED" },
                driverActionsFirst: { value: "00", description: "NO CONTRIBUTING ACTION" },

                occupantSeatingLocation: "1L",
                occupantEjection: { value: "1", description: "NOT EJECTED" },
                occupantMedicalFacilityTransport: { value: "00", description: "NOT TRANSPORTED" },
                occupantAirBagDeployment: { value: "00", description: "NOT DEPLOYED" },
                occupantRestraintDevice: { value: "13", description: "SHOULDER & LAP BELT" },

                injuryStatus: { value: "0", description: "NO APPARENT INJURY" },
                injuryContributingActionFirst: { value: "00", description: "NO IMPROPER ACTION" },

                alcoholDrugsSuspectedUse: { value: "00", description: "NONE" },
                alcoholDrugsAlcoholTestStatus: { value: "1", description: "TEST NOT GIVEN" },
                alcoholDrugsDrugTestStatus: { value: "1", description: "TEST NOT GIVEN" },

                passengers: [
                    {
                        personNumber: "2",
                        unitNumber: "1",
                        firstName: "Alice",
                        lastName: "Whitfield",
                        address: "902 Rosewood Dr",
                        city: "Columbia",
                        state: { value: "SC", description: "SOUTH CAROLINA" },
                        zipCode: "29205",
                        dateOfBirth: "1990-11-02",
                        injuryStatus: { value: "1", description: "POSSIBLE INJURY" },
                        sex: { value: "F", description: "FEMALE" },
                        race: "W",
                        seatingLocation: "22",
                        ejection: { value: "1", description: "NOT EJECTED" },
                        medicalFacilityTransport: { value: "11", description: "EMS GROUND" },
                        airBagDeployment: { value: "00", description: "NOT DEPLOYED" },
                        restraintDevice: { value: "13", description: "SHOULDER & LAP BELT" }
                    }
                ],

                personOfficerName: "A Vainavicz",
                personOfficerRank: "SGT",
                personOfficerCjaNumber: "0000"
            },
            {
                personHeaderPersonNumber: "3",
                personHeaderUnitId: "unit-2",
                personHeaderUnitNumber: "2",
                personHeaderPersonType: { value: "1", description: "MV DRIVER" },
                personHeaderCrashReportNumber: "2601947",

                personFirstName: "Teresa",
                personMiddleName: "K",
                personLastName: "Nakamura",
                personPhoneNumber: "803-555-0177",
                personContributedTo: { value: "1", description: "YES" },
                personDateOfBirth: "1979-06-25",
                personAddress: "45 Devine St",
                personCity: "Columbia",
                personState: { value: "SC", description: "SOUTH CAROLINA" },
                personZipCode: "29205",
                personSex: { value: "F", description: "FEMALE" },
                personRace: "A",

                driverLicenseNumber: "220184099",
                driverLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
                driverLicenseClass: "D",
                driverLicenseJurisdiction: { value: "1", description: "US STATE" },

                driverActionsDistraction: { value: "00", description: "NOT DISTRACTED" },
                driverActionsFirst: { value: "07", description: "FOLLOWED TOO CLOSELY" },
                driverActionsSecond: { value: "18", description: "INATTENTIVE, CARELESS, NEGLIGENT" },

                occupantSeatingLocation: "1L",
                occupantEjection: { value: "1", description: "NOT EJECTED" },
                occupantMedicalFacilityTransport: { value: "11", description: "EMS GROUND" },
                occupantAirBagDeployment: { value: "01", description: "DEPLOYED FRONT" },
                occupantRestraintDevice: { value: "13", description: "SHOULDER & LAP BELT" },

                injuryStatus: { value: "2", description: "SUSPECTED MINOR INJURY" },
                injuryContributingActionFirst: { value: "01", description: "INATTENTIVE DISTRACTED" },

                alcoholDrugsSuspectedUse: { value: "00", description: "NONE" },
                alcoholDrugsAlcoholTestStatus: { value: "2", description: "TEST GIVEN" },
                alcoholDrugsAlcoholTestType: { value: "1", description: "BREATH (ALCOHOL ONLY)" },
                alcoholDrugsBloodAlcoholContent: "0.00",
                alcoholDrugsDrugTestStatus: { value: "1", description: "TEST NOT GIVEN" },

                personOfficerName: "A Vainavicz",
                personOfficerRank: "SGT",
                personOfficerCjaNumber: "0000"
            }
        ],

        units: [
            {
                unitHeaderUnitNumber: "1",
                unitHeaderUnitId: "unit-1",
                unitHeaderFr10Number: "XX-088213",
                unitHeaderCrashReportNumber: "2601947",

                vehicleStatus: { value: "1", description: "IN TRANSPORT" },
                vehiclePlateNumber: "4471KD",
                vehicleState: { value: "SC", description: "SOUTH CAROLINA" },
                vehiclePlateExpires: "2027-04-30",
                vehicleIdentificationNumber: "4T1BF1FK5HU123456",
                vehicleDamageExtent: { value: "02", description: "FUNCTIONAL DAMAGE" },
                vehicleHitAndRun: { value: "2", description: "NO" },
                vehicleYear: 2019,
                vehicleMake: { value: "TOYT", description: "TOYOTA" },
                vehicleModel: { value: "CAM", description: "CAMRY" },
                vehicleBodyType: "4D SEDAN",
                vehicleOccupantCount: 2,

                insuranceCompany: "Palmetto Mutual",
                insuranceCdlRequired: { value: "2", description: "NO" },
                insuranceTowed: { value: "3", description: "NO" },
                insuranceEstimatedDamage: "3200",

                ownerFirstName: "James",
                ownerMiddleName: "R",
                ownerLastName: "Whitfield",
                ownerAddress: "902 Rosewood Dr",
                ownerCity: "Columbia",
                ownerState: { value: "SC", description: "SOUTH CAROLINA" },
                ownerZipCode: "29205",
                ownerDriverLicenseNumber: "104938271",

                travelDirection: { value: "E", description: "EAST" },
                travelSpeedRelated: { value: "5", description: "NO" },
                travelEstimatedSpeed: "0",
                travelSpeedLimit: "35",

                damageInitialPointOfContact: { value: "06", description: "CLOCK POSITION 6" },
                damageAreaOne: { value: "05", description: "CLOCK POSITION 5" },
                damageAreaTwo: { value: "07", description: "CLOCK POSITION 7" },

                unitTypeUnit: { value: "01", description: "AUTOMOBILE" },
                unitTypeEmergencyVehicleUse: { value: "77", description: "NOT APPLICABLE" },
                unitTypeSpecialFunction: { value: "00", description: "NO SPECIAL FUNCTION" },

                eventsMostHarmful: { value: "22", description: "MOVING MOTOR VEHICLE" },
                eventsSequenceFirst: { value: "22", description: "MOVING MOTOR VEHICLE" },

                roadwayGrade: { value: "01", description: "LEVEL" },
                roadwayAlignment: { value: "01", description: "STRAIGHT" },
                roadwayVehicleActionPriorToImpact: { value: "13", description: "STOPPED" },
                roadwayTrafficControlDeviceFirst: { value: "17", description: "TRAFFIC CONTROL SIGNAL" },
                roadwayVehicleContributingCircumstances: { value: "00", description: "NONE" },

                unitOfficerName: "A Vainavicz",
                unitOfficerRank: "SGT",
                unitOfficerCjaNumber: "0000"
            },
            {
                unitHeaderUnitNumber: "2",
                unitHeaderUnitId: "unit-2",
                unitHeaderFr10Number: "XX-088214",
                unitHeaderCrashReportNumber: "2601947",

                vehicleStatus: { value: "1", description: "IN TRANSPORT" },
                vehiclePlateNumber: "9920BR",
                vehicleState: { value: "SC", description: "SOUTH CAROLINA" },
                vehiclePlateExpires: "2026-11-30",
                vehicleIdentificationNumber: "1FTFW1E85MF987654",
                vehicleDamageExtent: { value: "03", description: "DISABLING DAMAGE" },
                vehicleHitAndRun: { value: "2", description: "NO" },
                vehicleYear: 2021,
                vehicleMake: { value: "FORD", description: "FORD" },
                vehicleModel: { value: "F15", description: "F-150" },
                vehicleBodyType: "PICKUP",
                vehicleOccupantCount: 1,

                insuranceCompany: "Congaree Casualty",
                insuranceCdlRequired: { value: "2", description: "NO" },
                insuranceTowed: { value: "1", description: "YES, DISABLED" },
                insuranceTowedBy: "Midlands Towing",
                insuranceEstimatedDamage: "9400",

                ownerFirstName: "Teresa",
                ownerLastName: "Nakamura",
                ownerAddress: "45 Devine St",
                ownerCity: "Columbia",
                ownerState: { value: "SC", description: "SOUTH CAROLINA" },
                ownerZipCode: "29205",
                ownerDriverLicenseNumber: "220184099",

                travelDirection: { value: "E", description: "EAST" },
                travelSpeedRelated: { value: "3", description: "YES, TOO FAST FOR CONDITION" },
                travelEstimatedSpeed: "38",
                travelSpeedLimit: "35",

                damageInitialPointOfContact: { value: "12", description: "CLOCK POSITION 12" },
                damageAreaOne: { value: "11", description: "CLOCK POSITION 11" },
                damageAreaTwo: { value: "01", description: "CLOCK POSITION 1" },

                unitTypeUnit: { value: "11", description: "PICKUP TRUCK" },
                unitTypeEmergencyVehicleUse: { value: "77", description: "NOT APPLICABLE" },
                unitTypeSpecialFunction: { value: "00", description: "NO SPECIAL FUNCTION" },

                eventsMostHarmful: { value: "22", description: "MOVING MOTOR VEHICLE" },
                eventsSequenceFirst: { value: "22", description: "MOVING MOTOR VEHICLE" },

                roadwayGrade: { value: "01", description: "LEVEL" },
                roadwayAlignment: { value: "01", description: "STRAIGHT" },
                roadwayVehicleActionPriorToImpact: { value: "01", description: "MOVEMENT ESSENTIALLY STRAIGHT AHEAD" },
                roadwayTrafficControlDeviceFirst: { value: "17", description: "TRAFFIC CONTROL SIGNAL" },
                roadwayVehicleContributingCircumstances: { value: "00", description: "NONE" },

                violationOneStatuteNumber: "56-5-1930",
                violationOneCharge: "Following too closely",
                violationOneTicketNumber: "20260000001947",

                unitOfficerName: "A Vainavicz",
                unitOfficerRank: "SGT",
                unitOfficerCjaNumber: "0000"
            }
        ]
    },

    minimal: {
        headerUnitCount: 1,

        collisionDate: "2026-09-03",
        collisionTime: "1612",
        collisionCounty: { value: "23", description: "GREENVILLE" },

        routeCategory: "SC",
        routeName: "Wade Hampton Blvd",

        coordinatesLatitude: "34.85261",
        coordinatesLongitude: "-82.39401",

        trafficwayDirection: { value: "02", description: "TWO WAY" },
        trafficwayDivided: { value: "01", description: "NOT DIVIDED" },

        conditionsLight: { value: "01", description: "DAYLIGHT" },
        conditionsWeatherFirst: { value: "01", description: "CLEAR (NO ADVERSE CONDITION)" },
        conditionsRoadSurface: { value: "01", description: "DRY" },
        conditionsMannerOfCollision: { value: "00", description: "NOT A COLLISION WITH MV IN TRANSPORT" },

        harmfulEventFirst: { value: "20", description: "ANIMAL (DEER ONLY)" },
        harmfulEventLocation: { value: "05", description: "ROADWAY" },

        junctionRelation: { value: "00", description: "NON-JUNCTION" },
        junctionSchoolBusRelated: { value: "3", description: "NO" },

        workZoneRelated: { value: "2", description: "NO" },

        collisionOfficerName: "A Vainavicz",

        narrativeText: "Single vehicle struck a deer that entered the roadway from the north shoulder. No injuries reported.",

        persons: [
            {
                personHeaderPersonNumber: "1",
                personHeaderUnitId: "unit-1",
                personHeaderUnitNumber: "1",
                personHeaderPersonType: { value: "1", description: "MV DRIVER" },
                personFirstName: "Renata",
                personLastName: "Coelho",
                driverLicenseNumber: "553019284",
                driverLicenseState: { value: "SC", description: "SOUTH CAROLINA" },
                injuryStatus: { value: "0", description: "NO APPARENT INJURY" }
            }
        ],

        units: [
            {
                unitHeaderUnitNumber: "1",
                unitHeaderUnitId: "unit-1",
                vehicleStatus: { value: "1", description: "IN TRANSPORT" },
                vehicleDamageExtent: { value: "01", description: "MINOR DAMAGE" },
                vehicleHitAndRun: { value: "2", description: "NO" },
                // the year is left unanswered, so a save omits it rather than reporting it as 0
                vehicleMake: { value: "HOND", description: "HONDA" },
                unitTypeUnit: { value: "01", description: "AUTOMOBILE" },
                eventsMostHarmful: { value: "20", description: "ANIMAL (DEER ONLY)" }
            }
        ]
    }
};
