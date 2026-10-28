import { describe, expect, it } from "vitest";
import { IOptionValue } from "@forms/core";
import { ValueListId } from "@forms/value-lists";

import { ITR310Service, TR310Service } from "../src/services";
import { TR310ValueListId } from "../src/value-lists";
import { createValueLists } from "./fixtures/mount";

/** How one of the service's option methods is called, and the list it should answer. */
interface IListAnswer {
    readonly list: string;
    readonly load: () => Promise<ReadonlyArray<IOptionValue>>;
    readonly parentValue?: string;
}

/** Loads a data file the generator reads. */
type DataFile = () => Promise<{ readonly default: ReadonlyArray<IOptionValue> }>;

/** The service's methods that load a box's options. */
type OptionMethod = Extract<keyof ITR310Service, `get${string}Options`>;

/** A list's id, as the report registers it. */
type TR310ListId = (typeof TR310ValueListId)[keyof typeof TR310ValueListId];

/** The data file each list is generated from; a list added to the report fails to compile until it is listed here. */
const sources: Record<TR310ListId, DataFile> = {
    [TR310ValueListId.actionPriorToImpact]: () => import("../data/actions-prior-to-impact.json"),
    [TR310ValueListId.airBagDeployment]: () => import("../data/air-bag-deployments.json"),
    [TR310ValueListId.alcoholTestType]: () => import("../data/alcohol-test-types.json"),
    [TR310ValueListId.barrierType]: () => import("../data/barrier-types.json"),
    [TR310ValueListId.cdlRequirement]: () => import("../data/cdl-requirements.json"),
    [TR310ValueListId.contributingAction]: () => import("../data/contributing-actions.json"),
    [TR310ValueListId.county]: () => import("../data/counties.json"),
    [TR310ValueListId.damageArea]: () => import("../data/damage-areas.json"),
    [TR310ValueListId.damageExtent]: () => import("../data/damage-extents.json"),
    [TR310ValueListId.driverAction]: () => import("../data/driver-actions.json"),
    [TR310ValueListId.driverDistraction]: () => import("../data/driver-distractions.json"),
    [TR310ValueListId.drugTestResult]: () => import("../data/drug-test-results.json"),
    [TR310ValueListId.drugTestType]: () => import("../data/drug-test-types.json"),
    [TR310ValueListId.ejection]: () => import("../data/ejections.json"),
    [TR310ValueListId.emergencyVehicleUse]: () => import("../data/emergency-vehicle-uses.json"),
    [TR310ValueListId.firstHarmfulEvent]: () => import("../data/first-harmful-events.json"),
    [TR310ValueListId.firstHarmfulEventLocation]: () => import("../data/first-harmful-event-locations.json"),
    [TR310ValueListId.gender]: () => import("../data/genders.json"),
    [TR310ValueListId.injuryStatus]: () => import("../data/injury-statuses.json"),
    [TR310ValueListId.intersectionType]: () => import("../data/intersection-types.json"),
    [TR310ValueListId.licenseJurisdiction]: () => import("../data/license-jurisdictions.json"),
    [TR310ValueListId.lightCondition]: () => import("../data/light-conditions.json"),
    [TR310ValueListId.mannerOfCollision]: () => import("../data/manners-of-collision.json"),
    [TR310ValueListId.medicalFacilityTransport]: () => import("../data/medical-facility-transports.json"),
    [TR310ValueListId.nonMotoristDistraction]: () => import("../data/non-motorist-distractions.json"),
    [TR310ValueListId.nonMotoristUnitType]: () => import("../data/non-motorist-unit-types.json"),
    [TR310ValueListId.personType]: () => import("../data/person-types.json"),
    [TR310ValueListId.relationToJunction]: () => import("../data/relations-to-junction.json"),
    [TR310ValueListId.restraintDevice]: () => import("../data/restraint-devices.json"),
    [TR310ValueListId.roadSurfaceCondition]: () => import("../data/road-surface-conditions.json"),
    [TR310ValueListId.roadwayAlignment]: () => import("../data/roadway-alignments.json"),
    [TR310ValueListId.roadwayContributingFactor]: () => import("../data/roadway-contributing-factors.json"),
    [TR310ValueListId.roadwayGrade]: () => import("../data/roadway-grades.json"),
    [TR310ValueListId.safetyEquipmentUse]: () => import("../data/safety-equipment-uses.json"),
    [TR310ValueListId.schoolBusRelation]: () => import("../data/school-bus-relations.json"),
    [TR310ValueListId.sequenceOfEvents]: () => import("../data/sequence-of-events.json"),
    [TR310ValueListId.specialFunction]: () => import("../data/special-functions.json"),
    [TR310ValueListId.speedRelation]: () => import("../data/speed-relations.json"),
    [TR310ValueListId.suspectedSubstanceUse]: () => import("../data/suspected-substance-uses.json"),
    [TR310ValueListId.testStatus]: () => import("../data/test-statuses.json"),
    [TR310ValueListId.towStatus]: () => import("../data/tow-statuses.json"),
    [TR310ValueListId.trafficControlDevice]: () => import("../data/traffic-control-devices.json"),
    [TR310ValueListId.trafficwayDirection]: () => import("../data/trafficway-directions.json"),
    [TR310ValueListId.trafficwayDivision]: () => import("../data/trafficway-divisions.json"),
    [TR310ValueListId.travelDirection]: () => import("../data/travel-directions.json"),
    [TR310ValueListId.unitStatus]: () => import("../data/unit-statuses.json"),
    [TR310ValueListId.unitType]: () => import("../data/unit-types.json"),
    [TR310ValueListId.vehicleActionPriorToImpact]: () => import("../data/vehicle-actions-prior-to-impact.json"),
    [TR310ValueListId.vehicleContributingCircumstance]: () => import("../data/vehicle-contributing-circumstances.json"),
    [TR310ValueListId.weatherCondition]: () => import("../data/weather-conditions.json"),
    [TR310ValueListId.workZoneCrashLocation]: () => import("../data/work-zone-crash-locations.json"),
    [TR310ValueListId.workZonePresence]: () => import("../data/work-zone-presences.json"),
    [TR310ValueListId.workZoneType]: () => import("../data/work-zone-types.json"),
    [TR310ValueListId.yesNo]: () => import("../data/yes-no.json"),
    [TR310ValueListId.yesNoUnknown]: () => import("../data/yes-no-unknown.json")
};

const valueLists = createValueLists();
const service = new TR310Service(valueLists);

describe("the report's value lists", () => {
    it.each<[string, DataFile]>(Object.entries(sources))("%s holds what its data file says", async (list, source) => {
        expect(await valueLists.getOptions(list)).toEqual((await source()).default);
    });

    it.each<[string, DataFile]>(Object.entries(sources))("%s has codes, each once", async list => {
        const codes = (await valueLists.getOptions(list)).map(option => option.value);

        expect(codes.length).toBeGreaterThan(0);
        expect(new Set(codes).size).toBe(codes.length);
    });
});

describe("the service's option methods", () => {
    /** Each option method and the list it answers; a method added to the service fails to compile until it is listed here. */
    const answers = {
        getActionPriorToImpactOptions: { list: TR310ValueListId.actionPriorToImpact, load: () => service.getActionPriorToImpactOptions() },
        getAirBagDeploymentOptions: { list: TR310ValueListId.airBagDeployment, load: () => service.getAirBagDeploymentOptions() },
        getAlcoholTestTypeOptions: { list: TR310ValueListId.alcoholTestType, load: () => service.getAlcoholTestTypeOptions() },
        getBarrierTypeOptions: { list: TR310ValueListId.barrierType, load: () => service.getBarrierTypeOptions() },
        getCdlRequirementOptions: { list: TR310ValueListId.cdlRequirement, load: () => service.getCdlRequirementOptions() },
        getContributingActionOptions: { list: TR310ValueListId.contributingAction, load: () => service.getContributingActionOptions() },
        getCountyOptions: { list: TR310ValueListId.county, load: () => service.getCountyOptions() },
        getDamageAreaOptions: { list: TR310ValueListId.damageArea, load: () => service.getDamageAreaOptions() },
        getDamageExtentOptions: { list: TR310ValueListId.damageExtent, load: () => service.getDamageExtentOptions() },
        getDriverActionOptions: { list: TR310ValueListId.driverAction, load: () => service.getDriverActionOptions() },
        getDriverDistractionOptions: { list: TR310ValueListId.driverDistraction, load: () => service.getDriverDistractionOptions() },
        getDrugTestResultOptions: { list: TR310ValueListId.drugTestResult, load: () => service.getDrugTestResultOptions() },
        getDrugTestTypeOptions: { list: TR310ValueListId.drugTestType, load: () => service.getDrugTestTypeOptions() },
        getEjectionOptions: { list: TR310ValueListId.ejection, load: () => service.getEjectionOptions() },
        getEmergencyVehicleUseOptions: { list: TR310ValueListId.emergencyVehicleUse, load: () => service.getEmergencyVehicleUseOptions() },
        getFirstHarmfulEventLocationOptions: { list: TR310ValueListId.firstHarmfulEventLocation, load: () => service.getFirstHarmfulEventLocationOptions() },
        getFirstHarmfulEventOptions: { list: TR310ValueListId.firstHarmfulEvent, load: () => service.getFirstHarmfulEventOptions() },
        getGenderOptions: { list: TR310ValueListId.gender, load: () => service.getGenderOptions() },
        getHeadInjuryOptions: { list: TR310ValueListId.yesNo, load: () => service.getHeadInjuryOptions() },
        getInjuryStatusOptions: { list: TR310ValueListId.injuryStatus, load: () => service.getInjuryStatusOptions() },
        getIntersectionTypeOptions: { list: TR310ValueListId.intersectionType, load: () => service.getIntersectionTypeOptions() },
        getLicenseJurisdictionOptions: { list: TR310ValueListId.licenseJurisdiction, load: () => service.getLicenseJurisdictionOptions() },
        getLightConditionOptions: { list: TR310ValueListId.lightCondition, load: () => service.getLightConditionOptions() },
        getMannerOfCollisionOptions: { list: TR310ValueListId.mannerOfCollision, load: () => service.getMannerOfCollisionOptions() },
        getMedicalFacilityTransportOptions: { list: TR310ValueListId.medicalFacilityTransport, load: () => service.getMedicalFacilityTransportOptions() },
        getNonMotoristDistractionOptions: { list: TR310ValueListId.nonMotoristDistraction, load: () => service.getNonMotoristDistractionOptions() },
        getNonMotoristUnitTypeOptions: { list: TR310ValueListId.nonMotoristUnitType, load: () => service.getNonMotoristUnitTypeOptions() },
        getPersonTypeOptions: { list: TR310ValueListId.personType, load: () => service.getPersonTypeOptions() },
        getRelationToJunctionOptions: { list: TR310ValueListId.relationToJunction, load: () => service.getRelationToJunctionOptions() },
        getRestraintDeviceOptions: { list: TR310ValueListId.restraintDevice, load: () => service.getRestraintDeviceOptions() },
        getRoadSurfaceConditionOptions: { list: TR310ValueListId.roadSurfaceCondition, load: () => service.getRoadSurfaceConditionOptions() },
        getRoadwayAlignmentOptions: { list: TR310ValueListId.roadwayAlignment, load: () => service.getRoadwayAlignmentOptions() },
        getRoadwayContributingFactorOptions: { list: TR310ValueListId.roadwayContributingFactor, load: () => service.getRoadwayContributingFactorOptions() },
        getRoadwayGradeOptions: { list: TR310ValueListId.roadwayGrade, load: () => service.getRoadwayGradeOptions() },
        getSafetyEquipmentUseOptions: { list: TR310ValueListId.safetyEquipmentUse, load: () => service.getSafetyEquipmentUseOptions() },
        getSchoolBusRelationOptions: { list: TR310ValueListId.schoolBusRelation, load: () => service.getSchoolBusRelationOptions() },
        getSequenceOfEventsOptions: { list: TR310ValueListId.sequenceOfEvents, load: () => service.getSequenceOfEventsOptions() },
        getSpecialFunctionOptions: { list: TR310ValueListId.specialFunction, load: () => service.getSpecialFunctionOptions() },
        getSpeedRelationOptions: { list: TR310ValueListId.speedRelation, load: () => service.getSpeedRelationOptions() },
        getStateOptions: { list: ValueListId.state, load: () => service.getStateOptions() },
        getSuspectedSubstanceUseOptions: { list: TR310ValueListId.suspectedSubstanceUse, load: () => service.getSuspectedSubstanceUseOptions() },
        getTestStatusOptions: { list: TR310ValueListId.testStatus, load: () => service.getTestStatusOptions() },
        getTowStatusOptions: { list: TR310ValueListId.towStatus, load: () => service.getTowStatusOptions() },
        getTrafficControlDeviceOptions: { list: TR310ValueListId.trafficControlDevice, load: () => service.getTrafficControlDeviceOptions() },
        getTrafficwayDirectionOptions: { list: TR310ValueListId.trafficwayDirection, load: () => service.getTrafficwayDirectionOptions() },
        getTrafficwayDivisionOptions: { list: TR310ValueListId.trafficwayDivision, load: () => service.getTrafficwayDivisionOptions() },
        getTravelDirectionOptions: { list: TR310ValueListId.travelDirection, load: () => service.getTravelDirectionOptions() },
        getUnitStatusOptions: { list: TR310ValueListId.unitStatus, load: () => service.getUnitStatusOptions() },
        getUnitTypeOptions: { list: TR310ValueListId.unitType, load: () => service.getUnitTypeOptions() },
        getVehicleActionPriorToImpactOptions: { list: TR310ValueListId.vehicleActionPriorToImpact, load: () => service.getVehicleActionPriorToImpactOptions() },
        getVehicleContributingCircumstanceOptions: { list: TR310ValueListId.vehicleContributingCircumstance, load: () => service.getVehicleContributingCircumstanceOptions() },
        getVehicleMakeOptions: { list: ValueListId.vehicleMake, load: () => service.getVehicleMakeOptions() },
        getVehicleModelOptions: { list: ValueListId.vehicleModel, load: () => service.getVehicleModelOptions("FORD"), parentValue: "FORD" },
        getWeatherConditionOptions: { list: TR310ValueListId.weatherCondition, load: () => service.getWeatherConditionOptions() },
        getWorkZoneCrashLocationOptions: { list: TR310ValueListId.workZoneCrashLocation, load: () => service.getWorkZoneCrashLocationOptions() },
        getWorkZonePresenceOptions: { list: TR310ValueListId.workZonePresence, load: () => service.getWorkZonePresenceOptions() },
        getWorkZoneTypeOptions: { list: TR310ValueListId.workZoneType, load: () => service.getWorkZoneTypeOptions() },
        getYesNoOptions: { list: TR310ValueListId.yesNo, load: () => service.getYesNoOptions() },
        getYesNoUnknownOptions: { list: TR310ValueListId.yesNoUnknown, load: () => service.getYesNoUnknownOptions() }
    } satisfies Record<OptionMethod, IListAnswer>;

    it.each<[string, IListAnswer]>(Object.entries(answers))("%s answers its own list", async (_, { list, load, parentValue }) => {
        expect(await load()).toEqual(await valueLists.getOptions(list, parentValue));
    });
});
