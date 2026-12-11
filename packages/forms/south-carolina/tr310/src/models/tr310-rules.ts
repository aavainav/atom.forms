import {
    militaryTimePattern,
    ComparisonOperator,
    CompositeCondition,
    CompositeRule,
    Condition,
    DateComparisonRule,
    DateRangeFieldRule,
    DistinctFieldsRule,
    FieldConditionRule,
    FieldValueCondition,
    LinkedPageCondition,
    LinkedPageRule,
    MaxLengthFieldRule,
    NumberRangeFieldRule,
    PatternFieldRule,
    RequiredFieldRule,
    Rule,
    RuleCollection,
    RuleIssueSeverity,
    SectionCollectionDefinition,
    SectionFilledCondition
} from "@forms/core";
import { TR310FormSchema } from "./tr310-form-schema";

/** The earliest date of birth the report accepts. */
const earliestDateOfBirth = new Date(Date.UTC(1900, 0, 1));

/** Matches a coordinate as the boxes take it: two degrees, then 5 to 7 decimals, signed or not. */
export const coordinatePattern = /^-?\d{2}\.\d{5,7}$/;

/** Matches the digits an unsigned whole number is written as, for the speed boxes. */
const wholeNumberPattern = /^\d*$/;

/** Matches the letters, digits, spaces and dashes a vehicle plate number may contain. */
const platePattern = /^[A-Za-z0-9 -]*$/;

/** Matches an investigating agency code: a county's `ccaa`, or a state agency's HP, TP or BP code. */
export const agencyCodePattern = /^(\d{4}|HP0[1-8]|TP0[1-7]|BP01)$/;

/** Matches the letters, digits and dashes an agency's own collision number may contain. */
export const internalAgencyPattern = /^[A-Za-z0-9-]*$/;

/** Matches the interstate route numbers that run through South Carolina. */
export const interstatePattern = /^0*(20|26|77|85|95|126|185|385|520|526|585)$/;

/** Matches a lane number, 00-20, or NL for no lane. */
export const laneNumberPattern = /^(0?\d|1\d|20|NL)$/i;

/** Matches a speed limit as it is posted: any value up to 25, then multiples of 5. */
export const postedSpeedPattern = /^(\d|1\d|2[0-5]|[3-9][05])$/;

/** Matches a blood alcohol result, 0.000 to 0.999. */
export const alcoholResultPattern = /^(0|0?\.\d{1,3})$/;

/** Matches an address that does not open with a PO Box, since the street address must come first. */
export const streetFirstPattern = /^(?!\s*P\.?\s*O\.?\s*BOX)/i;

/** Matches a South Carolina ZIP code, which opens with 29. */
const southCarolinaZipPattern = /^29/;

/** Matches the driver's own seat. */
const driverSeatPattern = /^1L$/i;

/** Matches any seat but the driver's own, which a passenger cannot have. */
const notDriverSeatPattern = /^(?!1L$)/i;

/** Matches a witness row's type of person: W, a witness, or P, a property owner. */
const witnessTypePattern = /^[WP]$/i;

/** The code the report uses for a yes answer on its yes/no/unknown boxes. */
const yes = "1";

/** The code the report uses for a no answer on its yes/no/unknown boxes. */
const no = "2";

/** The person type code for a motor vehicle driver, as against a non-motorist. */
const driver = "1";

/** The person type code for a non-motorist. */
const nonMotorist = "3";

/** The special functions of an emergency vehicle: ambulance, police, utility, fire and the incident responders. */
const emergencyFunctions = ["30", "31", "32", "33", "34", "35", "36", "37"];

/** The traffic control device code for other pavement markings, which the dictionary asks to be used only when the markings played a part. */
const otherPavementMarkings = "24";

/** The unit types with no seat belts or air bags: motorcycles and mopeds. */
const motorcycleTypes = ["15", "16", "17"];

/** The unit types whose riders the dictionary asks about a head injury: motorcycles, mopeds and motorized bikes. */
const headInjuryTypes = ["15", "16", "17", "40"];

/** The unit types whose riders the dictionary asks about a helmet: motorcycles, the auto cycle, the other vehicles and other motor vehicles. */
const helmetTypes = ["15", "16", "17", "18", "40", "41", "42", "43", "44", "45", "46", "50", "88"];

/** The non-motorist unit types whose people the dictionary asks about a helmet: everyone but a train. */
const helmetNonMotoristTypes = ["62", "63", "64", "65", "66", "67", "68", "69"];

/** The unit types the dictionary holds to a year, make, model, VIN, plate and insurance. */
const motorVehicleTypes = ["01", "02", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "23", "24", "25", "26", "27", "28", "29", "30"];

/** The fields a passenger row carries, the same on a person page and among the narrative page's additional passengers. */
type PassengerFields = TR310FormSchema["passengersFields"] | TR310FormSchema["additionalPassengersFields"];

/** What a passenger row learns from the unit it rides in; the narrative page's rows ride in none they can be told from. */
interface IPassengerUnit {
    readonly isNotHitAndRun: Condition;
    readonly isOnHeadInjuryUnit: Condition;
    readonly isOnMotorcycle: Condition;
}

/** Builds the validation rules for the SC TR-310 traffic collision report, from SCDPS's crash data dictionary. */
export function createRuleCollection(schema: TR310FormSchema): RuleCollection {
    const header = schema.headerFields;
    const collision = schema.collisionFields;
    const route = schema.routeFields;
    const coordinates = schema.coordinatesFields;
    const trafficway = schema.trafficwayFields;
    const barrier = schema.barrierFields;
    const conditions = schema.conditionsFields;
    const harmfulEvent = schema.harmfulEventFields;
    const junction = schema.junctionFields;
    const workZone = schema.workZoneFields;
    const collisionOfficer = schema.collisionOfficerFields;

    const personHeader = schema.personHeaderFields;
    const person = schema.personFields;
    const driverLicense = schema.driverLicenseFields;
    const driverActions = schema.driverActionsFields;
    const occupant = schema.occupantFields;
    const nonMotoristFields = schema.nonMotoristFields;
    const injury = schema.injuryFields;
    const safetyEquipment = schema.safetyEquipmentFields;
    const alcoholDrugs = schema.alcoholDrugsFields;

    const unitHeader = schema.unitHeaderFields;
    const vehicle = schema.vehicleFields;
    const insurance = schema.insuranceFields;
    const owner = schema.ownerFields;
    const travel = schema.travelFields;
    const damage = schema.damageFields;
    const unitType = schema.unitTypeFields;
    const events = schema.eventsFields;
    const roadway = schema.roadwayFields;

    const narrative = schema.narrativeFields;
    const witness = schema.witnessFields;
    const trafficControlDevices = [
        roadway.roadwayTrafficControlDeviceFirst,
        roadway.roadwayTrafficControlDeviceSecond,
        roadway.roadwayTrafficControlDeviceThird,
        roadway.roadwayTrafficControlDeviceFourth
    ];
    const diagram = schema.diagramFields;

    /** Satisfied unless the collision is on private property, which the dictionary asks much less of. A blank or unknown answer counts as a roadway. */
    const isRoadway = new FieldValueCondition(collision.collisionPrivatePropertyCollision, ComparisonOperator.notEquals, yes);

    /** Satisfied once the collision has been recorded as work zone related, which is what makes the work zone detail owed. */
    const isWorkZoneRelated = CompositeCondition.all(isRoadway, new FieldValueCondition(workZone.workZoneRelated, ComparisonOperator.equals, yes));

    /** Satisfied by any version after the first, which is an amendment or a correction. */
    const isLaterVersion = CompositeCondition.all(
        new FieldValueCondition(header.headerVersion, ComparisonOperator.isNotEmpty),
        new FieldValueCondition(header.headerVersion, ComparisonOperator.notIn, ["01", "1"])
    );

    /** Satisfied on a person page recording a motor vehicle driver rather than a non-motorist. */
    const isDriver = new FieldValueCondition(personHeader.personHeaderPersonType, ComparisonOperator.equals, driver);

    /** Satisfied on a person page recording a non-motorist rather than a driver. */
    const isNonMotorist = new FieldValueCondition(personHeader.personHeaderPersonType, ComparisonOperator.equals, nonMotorist);

    /** Satisfied on any person page whose type is known. */
    const isDriverOrNonMotorist = CompositeCondition.any(isDriver, isNonMotorist);

    /** Reads a condition on the person's own unit; a person linked to no unit satisfies none, and the link rule says so. */
    const onTheUnit = (condition: Condition) => new LinkedPageCondition(schema.personUnitLink, condition);

    /** Satisfied unless the person's unit hit and ran, which leaves much about its people unknown. */
    const isUnitNotHitAndRun = onTheUnit(new FieldValueCondition(vehicle.vehicleHitAndRun, ComparisonOperator.notEquals, yes));

    /** Satisfied when the person's unit was in transport, the only time its driver owes a licence. */
    const isUnitInTransport = onTheUnit(new FieldValueCondition(vehicle.vehicleStatus, ComparisonOperator.equals, "1"));

    const isOnMotorcycle = onTheUnit(new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.in, motorcycleTypes));
    const isOnHeadInjuryUnit = onTheUnit(new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.in, headInjuryTypes));
    const isOnHelmetUnit = onTheUnit(new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.in, helmetTypes));

    /** Satisfied by a driver or non-motorist whose unit stayed: who the dictionary asks for a name, a birth date and an address. */
    const isKnownPerson = CompositeCondition.all(isDriverOrNonMotorist, isUnitNotHitAndRun);

    /** Satisfied by a driver whose unit was in transport and stayed: who the dictionary asks for a licence. */
    const isLicenseOwed = CompositeCondition.all(isDriver, isUnitInTransport, isUnitNotHitAndRun);

    /** Satisfied by a driver holding a South Carolina licence, whose gender and race the licence gives. */
    const isLicensedInSouthCarolina = CompositeCondition.all(
        isDriver,
        new FieldValueCondition(driverLicense.driverLicenseState, ComparisonOperator.equals, "SC"),
        new FieldValueCondition(driverLicense.driverLicenseNumber, ComparisonOperator.isNotEmpty)
    );

    /** Satisfied by any other driver, of whom a blank gender or race is only a warning. */
    const isLicensedElsewhere = CompositeCondition.all(isDriver, CompositeCondition.any(
        new FieldValueCondition(driverLicense.driverLicenseState, ComparisonOperator.notEquals, "SC"),
        new FieldValueCondition(driverLicense.driverLicenseNumber, ComparisonOperator.isEmpty)
    ));

    /** Satisfied once the person has any injury at all. */
    const isInjured = CompositeCondition.all(
        new FieldValueCondition(injury.injuryStatus, ComparisonOperator.isNotEmpty),
        new FieldValueCondition(injury.injuryStatus, ComparisonOperator.notEquals, "0")
    );

    const isAlcoholSuspected = CompositeCondition.all(isRoadway, new FieldValueCondition(alcoholDrugs.alcoholDrugsSuspectedUse, ComparisonOperator.in, ["01", "03"]));
    const isDrugSuspected = CompositeCondition.all(isRoadway, new FieldValueCondition(alcoholDrugs.alcoholDrugsSuspectedUse, ComparisonOperator.in, ["02", "03"]));
    const isAlcoholTestGiven = CompositeCondition.all(isRoadway, new FieldValueCondition(alcoholDrugs.alcoholDrugsAlcoholTestStatus, ComparisonOperator.equals, "2"));
    const isDrugTestGiven = CompositeCondition.all(isRoadway, new FieldValueCondition(alcoholDrugs.alcoholDrugsDrugTestStatus, ComparisonOperator.equals, "2"));

    /** Satisfied by any unit but a parked one, which has no direction, speed or occupants to give. */
    const isNotParked = new FieldValueCondition(vehicle.vehicleStatus, ComparisonOperator.notEquals, "2");

    /** Satisfied by a motor vehicle that stayed at the scene, which owes what identifies it. */
    const isIdentifiableMotorVehicle = CompositeCondition.all(
        new FieldValueCondition(vehicle.vehicleHitAndRun, ComparisonOperator.equals, no),
        new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.in, motorVehicleTypes)
    );

    /** Satisfied by any other unit that stayed, of which a blank identifier is only a warning. */
    const isIdentifiableOtherUnit = CompositeCondition.all(
        new FieldValueCondition(vehicle.vehicleHitAndRun, ComparisonOperator.equals, no),
        new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.isNotEmpty),
        new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.notIn, motorVehicleTypes)
    );

    /** Satisfied by a motor vehicle, whatever happened to it. */
    const isMotorVehicle = new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.in, motorVehicleTypes);

    /** Satisfied by a witness row with anyone in it. */
    const isWitnessFilled = new SectionFilledCondition(schema.witnessSection);

    /** The rules a passenger row is held to once it holds anyone: a passenger, person type 2 in the dictionary. Without a unit, what the unit would decide is asked regardless. */
    const passengerRules = (rows: SectionCollectionDefinition, fields: PassengerFields, unit?: IPassengerUnit): Array<Rule> => {
        // the numbers the form writes are left out by the condition itself, as the numbering leaves them out
        const isFilled = new SectionFilledCondition(rows);
        const isInjured = CompositeCondition.all(
            new FieldValueCondition(fields.injuryStatus, ComparisonOperator.isNotEmpty),
            new FieldValueCondition(fields.injuryStatus, ComparisonOperator.notEquals, "0")
        );
        const whenFilled = (...conditions: Array<Condition>) => CompositeCondition.all(isFilled, ...conditions);
        const isKnown = unit ? [unit.isNotHitAndRun] : [];

        return [
            new RequiredFieldRule(fields.injuryStatus, "Injury Status is required").when(whenFilled()),
            new RequiredFieldRule(fields.dateOfBirth, "Person's Date of Birth is required").when(whenFilled(isInjured, ...isKnown)),
            // only a date that is there is checked, so an empty row raises none of these
            DateRangeFieldRule.notBefore(fields.dateOfBirth, earliestDateOfBirth, "Date of Birth cannot be before 01/01/1900"),
            DateRangeFieldRule.notInFuture(fields.dateOfBirth, "Date of Birth cannot be a Future Date"),
            DateComparisonRule.notAfter(fields.dateOfBirth, collision.collisionDate, "Person Date of Birth after Collision Date"),
            new RequiredFieldRule(fields.firstName, "Injured Person First Name is required").when(whenFilled(isInjured, ...isKnown)),
            new RequiredFieldRule(fields.lastName, "Injured Person Last Name is required").when(whenFilled(isInjured, ...isKnown)),
            new RequiredFieldRule(fields.address, "Injured Person Address is missing", RuleIssueSeverity.warning).when(whenFilled(isInjured, ...isKnown)),
            new RequiredFieldRule(fields.city, "Injured Person Address City is missing", RuleIssueSeverity.warning).when(whenFilled(isInjured, ...isKnown)),
            new RequiredFieldRule(fields.state, "Injured Person Address State is missing", RuleIssueSeverity.warning).when(whenFilled(isInjured, ...isKnown)),
            new RequiredFieldRule(fields.zipCode, "Injured Person Address Zip is missing", RuleIssueSeverity.warning).when(whenFilled(isInjured, ...isKnown)),
            new RequiredFieldRule(fields.sex, "Person Gender is missing", RuleIssueSeverity.warning).when(whenFilled(...isKnown)),
            new RequiredFieldRule(fields.race, "Person Race is missing", RuleIssueSeverity.warning).when(whenFilled(...isKnown)),
            new RequiredFieldRule(fields.seatingLocation, "Seating Position is missing", RuleIssueSeverity.warning).when(whenFilled()),
            new PatternFieldRule(fields.seatingLocation, notDriverSeatPattern, "MV Passenger cannot be in Driver Location").when(whenFilled()),
            new RequiredFieldRule(fields.restraintDevice, "Restraint Device is missing", RuleIssueSeverity.warning).when(whenFilled()),
            new RequiredFieldRule(fields.airBagDeployment, "Air Bag Deployment is required").when(whenFilled()),
            new RequiredFieldRule(fields.ejection, "Ejection Status is required").when(whenFilled()),
            new RequiredFieldRule(fields.medicalFacilityTransport, "Transported to Medical Facility is required").when(whenFilled(isInjured)),
            FieldConditionRule.noneOf(fields.headInjury, [yes], "Head Injury indicated with No Apparent Injury noted").when(
                whenFilled(new FieldValueCondition(fields.injuryStatus, ComparisonOperator.equals, "0"))
            ),
            // what only the unit can say: whether its riders wear seat belts, have air bags, or are asked about a head injury
            ...(unit ? [
                new RequiredFieldRule(fields.headInjury, "Head Injury is required").when(whenFilled(unit.isNotHitAndRun, unit.isOnHeadInjuryUnit)),
                FieldConditionRule.noneOf(fields.restraintDevice, ["11", "12", "13"], "Regular Motorcycle and Moped do not have Seat Belts, check Restraint Type or Unit Type").when(whenFilled(unit.isOnMotorcycle)),
                FieldConditionRule.oneOf(fields.airBagDeployment, ["7"], "Motorcycle or Moped Air Bag Deployment is not 7-Not Applicable", RuleIssueSeverity.warning).when(whenFilled(unit.isOnMotorcycle))
            ] : [])
        ];
    };

    return new RuleCollection([
        // header
        new RequiredFieldRule(header.headerUnitCount, "Number of Units is required"),
        new RequiredFieldRule(header.headerVersion, "Version Number is required"),
        new RequiredFieldRule(header.headerOfficerNotifiedDate, "Notification Date is required"),
        DateRangeFieldRule.notInFuture(header.headerOfficerNotifiedDate, "Notification Date cannot be a Future Date").withHint("Notified date, MM/DD/YYYY, not in the future"),
        new RequiredFieldRule(header.headerOfficerNotifiedTime, "Notification Time is required"),
        new PatternFieldRule(header.headerOfficerNotifiedTime, militaryTimePattern, "Invalid Time: enter the Notification Time as military HHmm").withHint("Notified time, military HHMM"),
        new RequiredFieldRule(header.headerOfficerArrivedDate, "Arrival Date is required"),
        DateRangeFieldRule.notInFuture(header.headerOfficerArrivedDate, "Arrival Date cannot be a Future Date").withHint("Arrived date, MM/DD/YYYY, not in the future"),
        new RequiredFieldRule(header.headerOfficerArrivedTime, "Arrival Time is required"),
        new PatternFieldRule(header.headerOfficerArrivedTime, militaryTimePattern, "Invalid Time: enter the Arrival Time as military HHmm").withHint("Arrived time, military HHMM"),
        new RequiredFieldRule(header.headerRoadwayClearedDate, "Cleared Date is required"),
        DateRangeFieldRule.notInFuture(header.headerRoadwayClearedDate, "Cleared Date cannot be a Future Date").withHint("Cleared date, MM/DD/YYYY, not in the future"),
        new RequiredFieldRule(header.headerRoadwayClearedTime, "Cleared Time is required"),
        new PatternFieldRule(header.headerRoadwayClearedTime, militaryTimePattern, "Invalid Time: enter the Cleared Time as military HHmm").withHint("Cleared time, military HHMM"),

        // collision
        new RequiredFieldRule(collision.collisionDate, "Date of Collision is required"),
        DateRangeFieldRule.notInFuture(collision.collisionDate, "Date of Collision cannot be a Future Date"),
        new RequiredFieldRule(collision.collisionTime, "Time of Collision is required"),
        new PatternFieldRule(collision.collisionTime, militaryTimePattern, "Invalid Time: enter the Time of Collision as military HHmm"),
        new RequiredFieldRule(collision.collisionCounty, "County is required"),
        new MaxLengthFieldRule(collision.collisionCityOrTown, 0, 100, "City/Town cannot be more than 100 characters"),
        new RequiredFieldRule(collision.collisionSecondaryCrash, "Secondary Crash is required"),
        new RequiredFieldRule(collision.collisionPrivatePropertyCollision, "Private Property Collision is required"),
        new RequiredFieldRule(collision.collisionTotalDamageOverThreshold, "Total Damage Indicator is required"),

        // route: a number for every category but county and outside trafficway, and a name where there is no number
        new RequiredFieldRule(route.routeCategory, "Route Category is required"),
        new RequiredFieldRule(route.routeNumber, "Route Number is required").when(CompositeCondition.all(
            new FieldValueCondition(route.routeCategory, ComparisonOperator.isNotEmpty),
            new FieldValueCondition(route.routeCategory, ComparisonOperator.notIn, ["5", "9"])
        )),
        new PatternFieldRule(route.routeNumber, interstatePattern, "Route Number not consistent for an Interstate Route").when(
            new FieldValueCondition(route.routeCategory, ComparisonOperator.equals, "1")
        ),
        new RequiredFieldRule(route.routeName, "Route Name is required").when(new FieldValueCondition(route.routeNumber, ComparisonOperator.isEmpty)),
        new MaxLengthFieldRule(route.routeName, 0, 36, "Route Name cannot be more than 36 characters"),
        new RequiredFieldRule(route.routeRailroadId, "Railroad Crossing Number is required at a railway grade crossing").when(
            new FieldValueCondition(junction.junctionRelation, ComparisonOperator.equals, "07")
        ),
        new MaxLengthFieldRule(route.routeRailroadId, 0, 7, "Railroad ID cannot be more than 7 characters"),
        new RequiredFieldRule(route.routeLaneNumber, "Lane Number is missing. NL is No Lane", RuleIssueSeverity.warning).when(isRoadway),
        new PatternFieldRule(route.routeLaneNumber, laneNumberPattern, "Lane Number must be 00-20 or NL"),
        new PatternFieldRule(route.routeLaneCount, wholeNumberPattern, "Number of Lanes must be a whole number"),
        new NumberRangeFieldRule(route.routeLaneCount, 0, 20, "Number of Lanes must be between 0 and 20"),
        CompositeRule.or(route.routeDistanceOffsetMiles, field => [
            new RequiredFieldRule(field),
            new RequiredFieldRule(route.routeDistanceOffsetFeet)
        ], "Distance Offset is required").when(isRoadway),
        new NumberRangeFieldRule(route.routeDistanceOffsetMiles, 0, 30, "Distance Offset must be between 0 and 30 miles"),

        // coordinates - the bounds are the ones printed beside the boxes, which are South Carolina's
        new RequiredFieldRule(coordinates.coordinatesLatitude, "Latitude is required"),
        new PatternFieldRule(coordinates.coordinatesLatitude, coordinatePattern, "Latitude must be two degrees and 5 to 7 decimals"),
        new NumberRangeFieldRule(coordinates.coordinatesLatitude, 32.01, 35.22, "Latitude must be between 32.01 and 35.22"),
        new RequiredFieldRule(coordinates.coordinatesLongitude, "Longitude is required"),
        new PatternFieldRule(coordinates.coordinatesLongitude, coordinatePattern, "Longitude must be two degrees and 5 to 7 decimals"),
        new NumberRangeFieldRule(coordinates.coordinatesLongitude, -83.38, -78.5, "Longitude must be between -83.38 and -78.5"),

        // trafficway, barrier and conditions: the dictionary warns of a blank one rather than refusing it
        new RequiredFieldRule(trafficway.trafficwayDirection, "Trafficway Direction is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(trafficway.trafficwayDivided, "Trafficway Divided is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(barrier.barrierType, "Barrier Type is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(conditions.conditionsLight, "Light Condition is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(conditions.conditionsWeatherFirst, "Weather Condition is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(conditions.conditionsRoadSurface, "Road Surface Condition is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(conditions.conditionsMannerOfCollision, "Manner of Collision is required").when(isRoadway),
        FieldConditionRule.blank(conditions.conditionsWeatherSecond, "Weather Condition 1 is 01-Clear and Weather Condition 2 not blank").when(
            new FieldValueCondition(conditions.conditionsWeatherFirst, ComparisonOperator.equals, "01")
        ),
        new DistinctFieldsRule([conditions.conditionsWeatherFirst, conditions.conditionsWeatherSecond], "Weather Condition 1 and 2 match"),

        // events and junction
        new RequiredFieldRule(harmfulEvent.harmfulEventFirst, "First Harmful Event is required").when(isRoadway),
        new RequiredFieldRule(harmfulEvent.harmfulEventLocation, "First Harmful Event Location is required").when(isRoadway),
        new RequiredFieldRule(junction.junctionRelation, "Relation to Junction is missing", RuleIssueSeverity.warning).when(isRoadway),
        new RequiredFieldRule(junction.junctionSchoolBusRelated, "School Bus Involved is required").when(isRoadway),
        new DistinctFieldsRule([junction.junctionContributingFactorFirst, junction.junctionContributingFactorSecond], "Roadway/Environment Factor 2 same as Factor 1"),

        // work zone: the detail is owed only once it is work zone related, and a blank one is a warning
        new RequiredFieldRule(workZone.workZoneRelated, "Work Zone indicator is required").when(isRoadway),
        new RequiredFieldRule(workZone.workZoneCrashLocation, "Work Zone Location is missing", RuleIssueSeverity.warning).when(isWorkZoneRelated),
        new RequiredFieldRule(workZone.workZoneType, "Work Zone Type is missing", RuleIssueSeverity.warning).when(isWorkZoneRelated),
        new RequiredFieldRule(workZone.workZoneWorkerPresent, "Workers Present is missing", RuleIssueSeverity.warning).when(isWorkZoneRelated),
        new RequiredFieldRule(workZone.workZoneLawEnforcement, "Law Enforcement Present in Work Zone is missing", RuleIssueSeverity.warning).when(isWorkZoneRelated),

        // witnesses and property owners: each filled row says which it is, and whose name it is
        new RequiredFieldRule(witness.type, "Type of Person, Witness or Property Owner is required").when(isWitnessFilled),
        new PatternFieldRule(witness.type, witnessTypePattern, "Type of Person must be W, a witness, or P, a property owner").when(isWitnessFilled),
        new RequiredFieldRule(witness.lastName, "Witness/Property Owner Last Name OR Business Name is required").when(isWitnessFilled),

        // investigating officer
        new RequiredFieldRule(collisionOfficer.collisionOfficerName, "Investigating Officer is required"),
        new MaxLengthFieldRule(collisionOfficer.collisionOfficerName, 0, 100, "Investigating Officer cannot be more than 100 characters"),
        new RequiredFieldRule(collisionOfficer.collisionOfficerRank, "Rank is required"),
        new MaxLengthFieldRule(collisionOfficer.collisionOfficerRank, 0, 10, "Rank cannot be more than 10 characters"),
        new RequiredFieldRule(collisionOfficer.collisionOfficerCjaNumber, "CJA Number is required"),
        new MaxLengthFieldRule(collisionOfficer.collisionOfficerCjaNumber, 0, 9, "CJA Number cannot be more than 9 characters"),
        new RequiredFieldRule(collisionOfficer.collisionOfficerJurisdiction, "Investigating Agency Code is required"),
        new PatternFieldRule(collisionOfficer.collisionOfficerJurisdiction, agencyCodePattern, "Invalid Investigating Agency Code"),
        new RequiredFieldRule(collisionOfficer.collisionOfficerInternalAgency, "Agency Specific Unique Number is required"),
        CompositeRule.and(collisionOfficer.collisionOfficerInternalAgency, field => [
            new MaxLengthFieldRule(field, 0, 16, "Agency Specific Unique Number cannot be more than 16 characters"),
            new PatternFieldRule(field, internalAgencyPattern, "Agency Specific Unique Number can only contain letters, numbers or dashes")
        ]),

        // person: evaluated per person page, and linked to its unit
        LinkedPageRule.linked(schema.personUnitLink, personHeader.personHeaderUnitNumber, "Person is not linked to a unit"),
        LinkedPageRule.unique(schema.personUnitLink, personHeader.personHeaderUnitNumber, "Another person is linked to this unit"),
        new RequiredFieldRule(personHeader.personHeaderPersonNumber, "Person Number is required"),
        new RequiredFieldRule(personHeader.personHeaderUnitNumber, "Unit Number is required"),
        new RequiredFieldRule(personHeader.personHeaderPersonType, "Person Type is required"),
        new RequiredFieldRule(person.personFirstName, "Person First Name is required").when(isKnownPerson),
        new MaxLengthFieldRule(person.personFirstName, 0, 50, "First Name cannot be more than 50 characters"),
        new MaxLengthFieldRule(person.personMiddleName, 0, 1, "Middle Initial cannot be more than 1 character"),
        new RequiredFieldRule(person.personMiddleName, "Middle Name is missing", RuleIssueSeverity.warning).when(CompositeCondition.all(isDriver, isUnitNotHitAndRun)),
        new RequiredFieldRule(person.personLastName, "Person Last Name is required").when(isKnownPerson),
        new MaxLengthFieldRule(person.personLastName, 0, 50, "Last Name cannot be more than 50 characters"),
        new RequiredFieldRule(person.personDateOfBirth, "Person's Date of Birth is required").when(isKnownPerson),
        DateRangeFieldRule.notBefore(person.personDateOfBirth, earliestDateOfBirth, "Date of Birth cannot be before 01/01/1900"),
        DateRangeFieldRule.notInFuture(person.personDateOfBirth, "Date of Birth cannot be a Future Date"),
        DateComparisonRule.notAfter(person.personDateOfBirth, collision.collisionDate, "Person Date of Birth after Collision Date"),
        new RequiredFieldRule(person.personAddress, "Address is required").when(isKnownPerson),
        new PatternFieldRule(person.personAddress, streetFirstPattern, "Physical Address needs to be first"),
        new RequiredFieldRule(person.personCity, "Address City is required").when(isKnownPerson),
        new RequiredFieldRule(person.personState, "Address State is required").when(isKnownPerson),
        new MaxLengthFieldRule(person.personZipCode, 0, 10, "Zip Code cannot be more than 10 characters"),
        new PatternFieldRule(person.personZipCode, southCarolinaZipPattern, "SC Zip Code invalid. Check Zip Code versus Address State", RuleIssueSeverity.warning).when(
            new FieldValueCondition(person.personState, ComparisonOperator.equals, "SC")
        ),
        new RequiredFieldRule(person.personContributedTo, "Contributed to Collision is required").when(isDriverOrNonMotorist),

        // gender and race: owed of a driver with an SC licence and of a non-motorist, a warning for any other driver
        new RequiredFieldRule(person.personSex, "Person Gender is required").when(CompositeCondition.all(isUnitNotHitAndRun, CompositeCondition.any(isLicensedInSouthCarolina, isNonMotorist))),
        new RequiredFieldRule(person.personSex, "Person Gender is missing", RuleIssueSeverity.warning).when(CompositeCondition.all(isUnitNotHitAndRun, isLicensedElsewhere)),
        new RequiredFieldRule(person.personRace, "Person Race is required").when(CompositeCondition.all(isUnitNotHitAndRun, CompositeCondition.any(isLicensedInSouthCarolina, isNonMotorist))),
        new RequiredFieldRule(person.personRace, "Person Race is missing", RuleIssueSeverity.warning).when(CompositeCondition.all(isUnitNotHitAndRun, isLicensedElsewhere)),

        // injury and the person's own occupant boxes
        new RequiredFieldRule(injury.injuryStatus, "Injury Status is required"),
        new RequiredFieldRule(occupant.occupantMedicalFacilityTransport, "Transported to Medical Facility is required").when(isInjured),
        new RequiredFieldRule(occupant.occupantEjection, "Ejection Status is required").when(isDriver),
        new RequiredFieldRule(occupant.occupantAirBagDeployment, "Air Bag Deployment is required").when(isDriver),
        FieldConditionRule.noneOf(occupant.occupantHeadInjury, [yes], "Head Injury indicated with No Apparent Injury noted").when(
            new FieldValueCondition(injury.injuryStatus, ComparisonOperator.equals, "0")
        ),
        new RequiredFieldRule(occupant.occupantHeadInjury, "Head Injury is required").when(CompositeCondition.all(isDriver, isUnitNotHitAndRun, isOnHeadInjuryUnit)),
        FieldConditionRule.noneOf(occupant.occupantRestraintDevice, ["11", "12", "13"], "Regular Motorcycle and Moped do not have Seat Belts, check Restraint Type or Unit Type").when(isOnMotorcycle),
        FieldConditionRule.oneOf(occupant.occupantAirBagDeployment, ["7"], "Motorcycle or Moped Air Bag Deployment is not 7-Not Applicable", RuleIssueSeverity.warning).when(isOnMotorcycle),
        new PatternFieldRule(occupant.occupantSeatingLocation, driverSeatPattern, "MV Driver not listed in normal Driver Position", RuleIssueSeverity.warning).when(isDriver),

        // passengers: each filled row on a person page, in that person's unit
        ...passengerRules(schema.passengersSection, schema.passengersFields, { isNotHitAndRun: isUnitNotHitAndRun, isOnHeadInjuryUnit, isOnMotorcycle }),

        // additional passengers: the same, but with no unit to follow, so its unit is the officer's to say
        ...passengerRules(schema.additionalPassengersSection, schema.additionalPassengersFields),
        new RequiredFieldRule(schema.additionalPassengersFields.unitNumber, "Unit Number is required").when(
            new SectionFilledCondition(schema.additionalPassengersSection)
        ),

        // a driver owes a licence and their actions, a non-motorist a unit type and theirs; neither owes the other's
        new RequiredFieldRule(driverLicense.driverLicenseNumber, "Driver License Number is required for a driver").when(isLicenseOwed),
        new MaxLengthFieldRule(driverLicense.driverLicenseNumber, 0, 25, "Driver License Number cannot be more than 25 characters"),
        new RequiredFieldRule(driverLicense.driverLicenseState, "Driver License State is required for a driver").when(isLicenseOwed),
        new RequiredFieldRule(driverLicense.driverLicenseJurisdiction, "Driver's License Jurisdiction is required").when(isLicenseOwed),
        new RequiredFieldRule(driverLicense.driverLicenseClass, "Driver Class is required").when(isLicenseOwed),
        new RequiredFieldRule(driverActions.driverActionsFirst, "Driver Action at Time of Crash is required").when(CompositeCondition.all(isRoadway, isDriver)),
        new DistinctFieldsRule([driverActions.driverActionsFirst, driverActions.driverActionsSecond, driverActions.driverActionsThird, driverActions.driverActionsFourth], "Driver Action at Time of Crash already entered"),
        new RequiredFieldRule(driverActions.driverActionsDistraction, "Driver Distraction is missing", RuleIssueSeverity.warning).when(CompositeCondition.all(isRoadway, isDriver)),
        new RequiredFieldRule(nonMotoristFields.nonMotoristUnitType, "Non-Motorist Unit Type is required for a non-motorist").when(isNonMotorist),
        new RequiredFieldRule(nonMotoristFields.nonMotoristDistraction, "Non-Motorist Distraction is missing", RuleIssueSeverity.warning).when(isNonMotorist),
        new RequiredFieldRule(injury.injuryContributingActionFirst, "Non-Motorist Contributing Actions/Circumstances is required").when(CompositeCondition.all(isRoadway, isNonMotorist)),
        new DistinctFieldsRule([injury.injuryContributingActionFirst, injury.injuryContributingActionSecond], "Non-Motorist Contributing Action 2 same as Action 1"),
        new RequiredFieldRule(injury.injuryActionPriorToImpact, "Non-Motorist Action Prior to Impact is missing", RuleIssueSeverity.warning).when(CompositeCondition.all(isRoadway, isNonMotorist)),

        new RequiredFieldRule(safetyEquipment.safetyEquipmentHelmetUse, "Helmet Use is required").when(CompositeCondition.any(
            isOnHelmetUnit,
            new FieldValueCondition(nonMotoristFields.nonMotoristUnitType, ComparisonOperator.in, helmetNonMotoristTypes)
        )),

        // a non-motorist's safety equipment, each a warning when left blank
        new RequiredFieldRule(safetyEquipment.safetyEquipmentProtectivePadsUse, "Protective Pad Use is missing", RuleIssueSeverity.warning).when(isNonMotorist),
        new RequiredFieldRule(safetyEquipment.safetyEquipmentOtherProtectiveUse, "Other Protective Safety Equipment Use is missing", RuleIssueSeverity.warning).when(isNonMotorist),
        new RequiredFieldRule(safetyEquipment.safetyEquipmentReflectiveClothingUse, "Reflective Clothing Use is missing", RuleIssueSeverity.warning).when(isNonMotorist),
        new RequiredFieldRule(safetyEquipment.safetyEquipmentLightingUse, "Lighting Use is missing", RuleIssueSeverity.warning).when(isNonMotorist),
        new RequiredFieldRule(safetyEquipment.safetyEquipmentOtherPreventativeUse, "Other Preventative Safety Equipment Use is missing", RuleIssueSeverity.warning).when(isNonMotorist),

        // alcohol and drugs: owed of a driver or non-motorist, and then the tests once one is suspected and then given
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsSuspectedUse, "Officer Suspects Use Of is required").when(CompositeCondition.all(isRoadway, isDriverOrNonMotorist)),
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsAlcoholTestStatus, "Alcohol Test Status is required for suspected use of Alcohol").when(isAlcoholSuspected),
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsAlcoholTestType, "Alcohol Test Type is required for Alcohol Test Given status").when(isAlcoholTestGiven),
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsBloodAlcoholContent, "Alcohol Results are required for Alcohol Test Given status").when(isAlcoholTestGiven),
        FieldConditionRule.blank(alcoholDrugs.alcoholDrugsAlcoholTestType, "Alcohol Test Type is not blank for Alcohol Test Not Given").when(CompositeCondition.all(
            isRoadway,
            new FieldValueCondition(alcoholDrugs.alcoholDrugsAlcoholTestStatus, ComparisonOperator.equals, "1")
        )),
        FieldConditionRule.blank(alcoholDrugs.alcoholDrugsBloodAlcoholContent, "Alcohol Test Results not blank, but Alcohol Test Status not 2-Test Given").when(
            new FieldValueCondition(alcoholDrugs.alcoholDrugsAlcoholTestStatus, ComparisonOperator.notEquals, "2")
        ),
        new PatternFieldRule(alcoholDrugs.alcoholDrugsBloodAlcoholContent, alcoholResultPattern, "Alcohol Results must be between 0.000 and 0.999"),
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsDrugTestStatus, "Drug Test Status is required for suspected use of Drugs").when(isDrugSuspected),
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsDrugTestType, "Drug Test Type is required for Drug Test Given status").when(isDrugTestGiven),
        new RequiredFieldRule(alcoholDrugs.alcoholDrugsDrugTestResult, "Drug Result is required for Drug Test Given status").when(isDrugTestGiven),

        // unit - evaluated once per unit page, the same way the person rules are
        new RequiredFieldRule(unitHeader.unitHeaderUnitNumber, "Unit Number is required"),
        new RequiredFieldRule(unitType.unitTypeUnit, "Unit Type is required"),
        new RequiredFieldRule(vehicle.vehicleStatus, "Unit Status is required"),
        new RequiredFieldRule(vehicle.vehicleDamageExtent, "Extent of Damage is required"),
        new RequiredFieldRule(vehicle.vehicleHitAndRun, "Hit & Run is required"),
        new RequiredFieldRule(vehicle.vehicleOccupantCount, "Number of People is required"),
        FieldConditionRule.oneOf(vehicle.vehicleHitAndRun, [yes], "Hit & Run Indicator NOT Yes for Vehicle Unit Type of 99-Unknown/Hit&Run", RuleIssueSeverity.warning).when(
            new FieldValueCondition(unitType.unitTypeUnit, ComparisonOperator.equals, "99")
        ),
        new NumberRangeFieldRule(vehicle.vehicleOccupantCount, 1, 99, "Zero only accepted for a Parked MV").when(isNotParked),

        // a motor vehicle that stayed owes what identifies it; any other unit that stayed is warned of what it lacks
        new RequiredFieldRule(vehicle.vehicleYear, "Vehicle Year is required").when(isIdentifiableMotorVehicle),
        new RequiredFieldRule(vehicle.vehicleYear, "Vehicle Year is missing", RuleIssueSeverity.warning).when(isIdentifiableOtherUnit),
        new RequiredFieldRule(vehicle.vehicleMake, "Vehicle Make is required").when(isIdentifiableMotorVehicle),
        new RequiredFieldRule(vehicle.vehicleMake, "Vehicle Make is missing", RuleIssueSeverity.warning).when(isIdentifiableOtherUnit),
        new RequiredFieldRule(vehicle.vehicleModel, "Vehicle Model is required").when(isIdentifiableMotorVehicle),
        new RequiredFieldRule(vehicle.vehicleModel, "Vehicle Model is missing", RuleIssueSeverity.warning).when(isIdentifiableOtherUnit),
        new RequiredFieldRule(vehicle.vehicleBodyType, "Vehicle Body Type is required").when(isIdentifiableMotorVehicle),
        new RequiredFieldRule(vehicle.vehicleBodyType, "Vehicle Body Type is missing", RuleIssueSeverity.warning).when(isIdentifiableOtherUnit),
        new RequiredFieldRule(vehicle.vehicleIdentificationNumber, "VIN is required").when(isMotorVehicle),
        new MaxLengthFieldRule(vehicle.vehicleIdentificationNumber, 0, 17, "VIN cannot be more than 17 characters"),
        new MaxLengthFieldRule(vehicle.vehicleIdentificationNumber, 17, 17, "Incomplete VIN, not 17 digits long", RuleIssueSeverity.warning).when(isMotorVehicle),
        new RequiredFieldRule(vehicle.vehiclePlateNumber, "Plate Number is required").when(isMotorVehicle),
        CompositeRule.and(vehicle.vehiclePlateNumber, field => [
            new MaxLengthFieldRule(field, 0, 8, "Vehicle Plate Number cannot be more than 8 characters"),
            new PatternFieldRule(field, platePattern, "Vehicle Plate Number can only contain letters, numbers, spaces or dashes")
        ]),
        new RequiredFieldRule(vehicle.vehicleState, "Registration Plate State is required").when(isMotorVehicle),
        new RequiredFieldRule(vehicle.vehiclePlateExpires, "Registration Expiration is required").when(isMotorVehicle),

        // insurance and towing
        new RequiredFieldRule(insurance.insuranceCompany, "Insurance Company is required").when(isIdentifiableMotorVehicle),
        new MaxLengthFieldRule(insurance.insuranceCompany, 0, 100, "Insurance Company cannot be more than 100 characters"),
        new RequiredFieldRule(insurance.insuranceCdlRequired, "CDL Required indicator is required"),
        new RequiredFieldRule(insurance.insuranceEstimatedDamage, "Estimated Vehicle Damage is required").when(isRoadway),
        new PatternFieldRule(insurance.insuranceEstimatedDamage, wholeNumberPattern, "Estimated Vehicle Damage must be a whole number"),
        new NumberRangeFieldRule(insurance.insuranceEstimatedDamage, 0, 9000000, "Estimated Vehicle Damage must be between 0 and 9,000,000"),
        new RequiredFieldRule(insurance.insuranceTowed, "Towed is required"),
        FieldConditionRule.oneOf(insurance.insuranceTowed, ["1"], "Towed inconsistent with Extent of Damage").when(
            new FieldValueCondition(vehicle.vehicleDamageExtent, ComparisonOperator.equals, "03")
        ),
        FieldConditionRule.blank(insurance.insuranceTowedBy, "Towed is No with Towed By not blank", RuleIssueSeverity.warning).when(
            new FieldValueCondition(insurance.insuranceTowed, ComparisonOperator.equals, "3")
        ),
        new RequiredFieldRule(insurance.insuranceTowedBy, "Towed By blank with Towed indicated", RuleIssueSeverity.warning).when(
            new FieldValueCondition(insurance.insuranceTowed, ComparisonOperator.in, ["1", "2"])
        ),
        new MaxLengthFieldRule(insurance.insuranceTowedBy, 0, 100, "Towed By cannot be more than 100 characters"),

        // owner
        new PatternFieldRule(owner.ownerAddress, streetFirstPattern, "Physical Address needs to be first"),

        // travel: a parked vehicle has no direction, speed or speed limit to give
        new RequiredFieldRule(travel.travelDirection, "Direction of Travel is missing", RuleIssueSeverity.warning).when(isNotParked),
        new RequiredFieldRule(travel.travelEstimatedSpeed, "Estimated Collision Speed is missing", RuleIssueSeverity.warning).when(CompositeCondition.all(isRoadway, isNotParked)),
        new PatternFieldRule(travel.travelEstimatedSpeed, wholeNumberPattern, "Estimated Speed must be a whole number"),
        new RequiredFieldRule(travel.travelSpeedLimit, "Speed Limit is required").when(CompositeCondition.all(isRoadway, isNotParked)),
        new PatternFieldRule(travel.travelSpeedLimit, wholeNumberPattern, "Speed Limit must be a whole number"),
        new PatternFieldRule(travel.travelSpeedLimit, postedSpeedPattern, "Speed Limit invalid, not an increment of 5", RuleIssueSeverity.warning),

        // damage, unit type, events and roadway
        new RequiredFieldRule(damage.damageInitialPointOfContact, "Initial Point of Contact is required"),
        new DistinctFieldsRule([
            damage.damageInitialPointOfContact,
            damage.damageAreaOne, damage.damageAreaTwo, damage.damageAreaThree, damage.damageAreaFour,
            damage.damageAreaFive, damage.damageAreaSix, damage.damageAreaSeven, damage.damageAreaEight,
            damage.damageAreaNine, damage.damageAreaTen, damage.damageAreaEleven, damage.damageAreaTwelve
        ], "Damage Area duplicated"),
        new RequiredFieldRule(unitType.unitTypeEmergencyVehicleUse, "Emergency Vehicle Use is required"),
        new RequiredFieldRule(unitType.unitTypeSpecialFunction, "Special Function of MV is missing", RuleIssueSeverity.warning),
        FieldConditionRule.oneOf(unitType.unitTypeSpecialFunction, emergencyFunctions, "Special Function and Emergency Vehicle Use do not agree", RuleIssueSeverity.warning).when(
            new FieldValueCondition(unitType.unitTypeEmergencyVehicleUse, ComparisonOperator.in, ["01", "02", "03", "04"])
        ),
        new RequiredFieldRule(events.eventsMostHarmful, "Most Harmful Event is required"),
        new RequiredFieldRule(events.eventsSequenceFirst, "First Sequence of Events is required").when(isRoadway),
        new RequiredFieldRule(roadway.roadwayTrafficControlDeviceFirst, "Traffic Control Device is required"),
        new DistinctFieldsRule(trafficControlDevices, "Traffic Control Device already entered"),
        ...trafficControlDevices.map(device => FieldConditionRule.noneOf(device, [otherPavementMarkings], "24-Other Pavement Markings should only be used if the pavement markings were involved in or related to the collision. Otherwise choose 00-No Controls", RuleIssueSeverity.warning)),
        new RequiredFieldRule(roadway.roadwayAlignment, "Roadway Horizontal Alignment is missing", RuleIssueSeverity.warning),
        new RequiredFieldRule(roadway.roadwayGrade, "Roadway Grade is missing", RuleIssueSeverity.warning),
        new RequiredFieldRule(roadway.roadwayVehicleContributingCircumstances, "Contributing Circumstances - Vehicle is required"),
        new RequiredFieldRule(roadway.roadwayVehicleActionPriorToImpact, "Vehicle Action Prior to Impact is missing", RuleIssueSeverity.warning),

        // narrative and diagram
        new RequiredFieldRule(narrative.narrativeText, "Narrative is required"),
        new MaxLengthFieldRule(narrative.narrativeText, 50, Number.MAX_SAFE_INTEGER, "Minimum characters for the Narrative not met"),
        new MaxLengthFieldRule(narrative.narrativeText, 0, 1000, "Narrative cannot be more than 1000 characters"),
        new RequiredFieldRule(narrative.narrativeAmendedOrCorrectedNotes, "Amend/Correction Notes are required").when(isLaterVersion),
        new RequiredFieldRule(diagram.diagramContent, "Diagram is required").when(isRoadway)
    ]);
}
