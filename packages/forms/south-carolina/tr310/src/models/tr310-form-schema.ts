import {
    defineFields,
    IPageLink,
    ISchema,
    BehaviorCollection,
    BooleanFieldModel,
    DefinitionFactory,
    ExternalFieldModel,
    FieldDefinition,
    FormDefinition,
    HiddenFieldModel,
    NumberFieldModel,
    OptionFieldModel,
    PageDefinition,
    RuleCollection,
    Schema,
    SectionCollectionDefinition,
    SectionDefinition,
    StringFieldModel
} from "@forms/core";

import { TR310FormModel } from "./tr310-form";
import { createBehaviorCollection } from "./tr310-behaviors";
import { createRuleCollection } from "./tr310-rules";

import { BarrierSectionModel } from "./collision-page/barrier-section";
import { BaseIntersectionSectionModel } from "./collision-page/base-intersection-section";
import { CollisionOfficerSectionModel } from "./collision-page/collision-officer-section";
import { CollisionPageModel } from "./collision-page/collision-page";
import { CollisionSectionModel } from "./collision-page/collision-section";
import { ConditionsSectionModel } from "./collision-page/conditions-section";
import { CoordinatesSectionModel } from "./collision-page/coordinates-section";
import { HarmfulEventSectionModel } from "./collision-page/harmful-event-section";
import { HeaderSectionModel } from "./collision-page/header-section";
import { JunctionSectionModel } from "./collision-page/junction-section";
import { RouteSectionModel } from "./collision-page/route-section";
import { SecondIntersectionSectionModel } from "./collision-page/second-intersection-section";
import { TrafficwaySectionModel } from "./collision-page/trafficway-section";
import { WitnessSectionModel } from "./collision-page/witness-section";
import { WorkZoneSectionModel } from "./collision-page/work-zone-section";
import { AdditionalPassengersSectionModel } from "./narrative-page/additional-passengers-section";
import { DiagramSectionModel } from "./narrative-page/diagram-section";
import { NarrativeHeaderSectionModel } from "./narrative-page/narrative-header-section";
import { NarrativeOfficerSectionModel } from "./narrative-page/narrative-officer-section";
import { NarrativePageModel } from "./narrative-page/narrative-page";
import { NarrativeSectionModel } from "./narrative-page/narrative-section";
import { AlcoholDrugsSectionModel } from "./person-page/alcohol-drugs-section";
import { DriverActionsSectionModel } from "./person-page/driver-actions-section";
import { DriverLicenseSectionModel } from "./person-page/driver-license-section";
import { InjurySectionModel } from "./person-page/injury-section";
import { NonMotoristSectionModel } from "./person-page/non-motorist-section";
import { OccupantSectionModel } from "./person-page/occupant-section";
import { PassengersSectionModel } from "./person-page/passengers-section";
import { PersonHeaderSectionModel } from "./person-page/person-header-section";
import { PersonOfficerSectionModel } from "./person-page/person-officer-section";
import { PersonPageModel } from "./person-page/person-page";
import { PersonSectionModel } from "./person-page/person-section";
import { SafetyEquipmentSectionModel } from "./person-page/safety-equipment-section";
import { DamageSectionModel } from "./unit-page/damage-section";
import { EventsSectionModel } from "./unit-page/events-section";
import { InsuranceSectionModel } from "./unit-page/insurance-section";
import { OwnerSectionModel } from "./unit-page/owner-section";
import { RoadwaySectionModel } from "./unit-page/roadway-section";
import { TravelSectionModel } from "./unit-page/travel-section";
import { UnitHeaderSectionModel } from "./unit-page/unit-header-section";
import { UnitOfficerSectionModel } from "./unit-page/unit-officer-section";
import { UnitPageModel } from "./unit-page/unit-page";
import { UnitTypeSectionModel } from "./unit-page/unit-type-section";
import { VehicleSectionModel } from "./unit-page/vehicle-section";
import { ViolationsSectionModel } from "./unit-page/violations-section";

export interface ITR310FormSchema extends ISchema {
    readonly collisionPage: PageDefinition<CollisionPageModel>;
    readonly personPage: PageDefinition<PersonPageModel>;
    readonly unitPage: PageDefinition<UnitPageModel>;
    readonly narrativePage: PageDefinition<NarrativePageModel>;

    readonly headerSection: SectionDefinition<HeaderSectionModel>;
    readonly headerFields: {
        readonly headerPageNumber: FieldDefinition<StringFieldModel>;
        readonly headerPageCount: FieldDefinition<StringFieldModel>;
        readonly headerVersion: FieldDefinition<StringFieldModel>;
        readonly headerUnitCount: FieldDefinition<NumberFieldModel>;
        readonly headerCrashReportNumber: FieldDefinition<StringFieldModel>;
        readonly headerAmended: FieldDefinition<StringFieldModel>;
        readonly headerCorrected: FieldDefinition<StringFieldModel>;
        readonly headerOfficerNotifiedDate: FieldDefinition<StringFieldModel>;
        readonly headerOfficerNotifiedTime: FieldDefinition<StringFieldModel>;
        readonly headerOfficerArrivedDate: FieldDefinition<StringFieldModel>;
        readonly headerOfficerArrivedTime: FieldDefinition<StringFieldModel>;
        readonly headerRoadwayClearedDate: FieldDefinition<StringFieldModel>;
        readonly headerRoadwayClearedTime: FieldDefinition<StringFieldModel>;
    };

    readonly collisionSection: SectionDefinition<CollisionSectionModel>;
    readonly collisionFields: {
        readonly collisionDate: FieldDefinition<StringFieldModel>;
        readonly collisionTime: FieldDefinition<StringFieldModel>;
        readonly collisionCounty: FieldDefinition<OptionFieldModel>;
        readonly collisionCityOrTown: FieldDefinition<StringFieldModel>;
        readonly collisionSecondaryCrash: FieldDefinition<OptionFieldModel>;
        readonly collisionPrivatePropertyCollision: FieldDefinition<OptionFieldModel>;
        readonly collisionTotalDamageOverThreshold: FieldDefinition<OptionFieldModel>;
        readonly collisionPicturesTaken: FieldDefinition<BooleanFieldModel>;
    };

    readonly routeSection: SectionDefinition<RouteSectionModel>;
    readonly routeFields: {
        readonly routeCategory: FieldDefinition<StringFieldModel>;
        readonly routeAuxiliary: FieldDefinition<StringFieldModel>;
        readonly routeNumber: FieldDefinition<StringFieldModel>;
        readonly routeName: FieldDefinition<StringFieldModel>;
        readonly routeRailroadId: FieldDefinition<StringFieldModel>;
        readonly routeLaneNumber: FieldDefinition<StringFieldModel>;
        readonly routeLaneCount: FieldDefinition<StringFieldModel>;
        readonly routeDistanceOffsetMiles: FieldDefinition<StringFieldModel>;
        readonly routeDistanceOffsetFeet: FieldDefinition<StringFieldModel>;
        readonly routeDirection: FieldDefinition<StringFieldModel>;
    };

    readonly baseIntersectionSection: SectionDefinition<BaseIntersectionSectionModel>;
    readonly baseIntersectionFields: {
        readonly baseIntersectionCategory: FieldDefinition<StringFieldModel>;
        readonly baseIntersectionAuxiliary: FieldDefinition<StringFieldModel>;
        readonly baseIntersectionRouteNumber: FieldDefinition<StringFieldModel>;
        readonly baseIntersectionRouteName: FieldDefinition<StringFieldModel>;
    };

    readonly secondIntersectionSection: SectionDefinition<SecondIntersectionSectionModel>;
    readonly secondIntersectionFields: {
        readonly secondIntersectionCategory: FieldDefinition<StringFieldModel>;
        readonly secondIntersectionAuxiliary: FieldDefinition<StringFieldModel>;
        readonly secondIntersectionRouteNumber: FieldDefinition<StringFieldModel>;
        readonly secondIntersectionRouteName: FieldDefinition<StringFieldModel>;
    };

    readonly coordinatesSection: SectionDefinition<CoordinatesSectionModel>;
    readonly coordinatesFields: {
        readonly coordinatesLatitude: FieldDefinition<StringFieldModel>;
        readonly coordinatesLongitude: FieldDefinition<StringFieldModel>;
    };

    readonly trafficwaySection: SectionDefinition<TrafficwaySectionModel>;
    readonly trafficwayFields: {
        readonly trafficwayDirection: FieldDefinition<OptionFieldModel>;
        readonly trafficwayDivided: FieldDefinition<OptionFieldModel>;
    };

    readonly barrierSection: SectionDefinition<BarrierSectionModel>;
    readonly barrierFields: {
        readonly barrierType: FieldDefinition<OptionFieldModel>;
        readonly barrierIntersectionType: FieldDefinition<OptionFieldModel>;
    };

    readonly conditionsSection: SectionDefinition<ConditionsSectionModel>;
    readonly conditionsFields: {
        readonly conditionsLight: FieldDefinition<OptionFieldModel>;
        readonly conditionsWeatherFirst: FieldDefinition<OptionFieldModel>;
        readonly conditionsWeatherSecond: FieldDefinition<OptionFieldModel>;
        readonly conditionsRoadSurface: FieldDefinition<OptionFieldModel>;
        readonly conditionsMannerOfCollision: FieldDefinition<OptionFieldModel>;
    };

    readonly harmfulEventSection: SectionDefinition<HarmfulEventSectionModel>;
    readonly harmfulEventFields: {
        readonly harmfulEventFirst: FieldDefinition<OptionFieldModel>;
        readonly harmfulEventLocation: FieldDefinition<OptionFieldModel>;
    };

    readonly junctionSection: SectionDefinition<JunctionSectionModel>;
    readonly junctionFields: {
        readonly junctionRelation: FieldDefinition<OptionFieldModel>;
        readonly junctionContributingFactorFirst: FieldDefinition<OptionFieldModel>;
        readonly junctionContributingFactorSecond: FieldDefinition<OptionFieldModel>;
        readonly junctionSchoolBusRelated: FieldDefinition<OptionFieldModel>;
    };

    readonly workZoneSection: SectionDefinition<WorkZoneSectionModel>;
    readonly workZoneFields: {
        readonly workZoneRelated: FieldDefinition<OptionFieldModel>;
        readonly workZoneCrashLocation: FieldDefinition<OptionFieldModel>;
        readonly workZoneType: FieldDefinition<OptionFieldModel>;
        readonly workZoneWorkerPresent: FieldDefinition<OptionFieldModel>;
        readonly workZoneLawEnforcement: FieldDefinition<OptionFieldModel>;
    };

    readonly witnessSection: SectionCollectionDefinition<WitnessSectionModel>;
    readonly witnessFields: {
        readonly type: FieldDefinition<StringFieldModel>;
        readonly firstName: FieldDefinition<StringFieldModel>;
        readonly middleInitial: FieldDefinition<StringFieldModel>;
        readonly lastName: FieldDefinition<StringFieldModel>;
        readonly address: FieldDefinition<StringFieldModel>;
        readonly city: FieldDefinition<StringFieldModel>;
        readonly state: FieldDefinition<OptionFieldModel>;
        readonly zipCode: FieldDefinition<StringFieldModel>;
        readonly telephone: FieldDefinition<StringFieldModel>;
        readonly propertyDamageAmount: FieldDefinition<StringFieldModel>;
        readonly propertyDamageDescription: FieldDefinition<StringFieldModel>;
    };

    readonly collisionOfficerSection: SectionDefinition<CollisionOfficerSectionModel>;
    readonly collisionOfficerFields: {
        readonly collisionOfficerName: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerRank: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerCjaNumber: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerJurisdiction: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerReviewerName: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerReviewerRank: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerReviewDate: FieldDefinition<StringFieldModel>;
        readonly collisionOfficerInternalAgency: FieldDefinition<StringFieldModel>;
    };

    readonly personHeaderSection: SectionDefinition<PersonHeaderSectionModel>;
    readonly personHeaderFields: {
        readonly personHeaderPersonNumber: FieldDefinition<StringFieldModel>;
        readonly personHeaderUnitNumber: FieldDefinition<StringFieldModel>;
        readonly personHeaderPersonType: FieldDefinition<OptionFieldModel>;
        readonly personHeaderCrashReportNumber: FieldDefinition<StringFieldModel>;
        readonly personHeaderPersonId: FieldDefinition<HiddenFieldModel>;
        readonly personHeaderUnitId: FieldDefinition<HiddenFieldModel>;
    };

    readonly personSection: SectionDefinition<PersonSectionModel>;
    readonly personFields: {
        readonly personFirstName: FieldDefinition<StringFieldModel>;
        readonly personMiddleName: FieldDefinition<StringFieldModel>;
        readonly personLastName: FieldDefinition<StringFieldModel>;
        readonly personPhoneNumber: FieldDefinition<StringFieldModel>;
        readonly personContributedTo: FieldDefinition<OptionFieldModel>;
        readonly personDateOfBirth: FieldDefinition<StringFieldModel>;
        readonly personAddress: FieldDefinition<StringFieldModel>;
        readonly personCity: FieldDefinition<StringFieldModel>;
        readonly personState: FieldDefinition<OptionFieldModel>;
        readonly personZipCode: FieldDefinition<StringFieldModel>;
        readonly personSex: FieldDefinition<OptionFieldModel>;
        readonly personRace: FieldDefinition<StringFieldModel>;
    };

    readonly driverLicenseSection: SectionDefinition<DriverLicenseSectionModel>;
    readonly driverLicenseFields: {
        readonly driverLicenseNumber: FieldDefinition<StringFieldModel>;
        readonly driverLicenseState: FieldDefinition<OptionFieldModel>;
        readonly driverLicenseClass: FieldDefinition<StringFieldModel>;
        readonly driverLicenseJurisdiction: FieldDefinition<OptionFieldModel>;
    };

    readonly driverActionsSection: SectionDefinition<DriverActionsSectionModel>;
    readonly driverActionsFields: {
        readonly driverActionsDistraction: FieldDefinition<OptionFieldModel>;
        readonly driverActionsFirst: FieldDefinition<OptionFieldModel>;
        readonly driverActionsSecond: FieldDefinition<OptionFieldModel>;
        readonly driverActionsThird: FieldDefinition<OptionFieldModel>;
        readonly driverActionsFourth: FieldDefinition<OptionFieldModel>;
    };

    readonly occupantSection: SectionDefinition<OccupantSectionModel>;
    readonly occupantFields: {
        readonly occupantSeatingLocation: FieldDefinition<StringFieldModel>;
        readonly occupantEjection: FieldDefinition<OptionFieldModel>;
        readonly occupantMedicalFacilityTransport: FieldDefinition<OptionFieldModel>;
        readonly occupantHeadInjury: FieldDefinition<OptionFieldModel>;
        readonly occupantAirBagDeployment: FieldDefinition<OptionFieldModel>;
        readonly occupantRestraintDevice: FieldDefinition<OptionFieldModel>;
    };

    readonly nonMotoristSection: SectionDefinition<NonMotoristSectionModel>;
    readonly nonMotoristFields: {
        readonly nonMotoristUnitType: FieldDefinition<OptionFieldModel>;
        readonly nonMotoristDistraction: FieldDefinition<OptionFieldModel>;
    };

    readonly injurySection: SectionDefinition<InjurySectionModel>;
    readonly injuryFields: {
        readonly injuryStatus: FieldDefinition<OptionFieldModel>;
        readonly injuryContributingActionFirst: FieldDefinition<OptionFieldModel>;
        readonly injuryContributingActionSecond: FieldDefinition<OptionFieldModel>;
        readonly injuryActionPriorToImpact: FieldDefinition<OptionFieldModel>;
    };

    readonly safetyEquipmentSection: SectionDefinition<SafetyEquipmentSectionModel>;
    readonly safetyEquipmentFields: {
        readonly safetyEquipmentHelmetUse: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipmentProtectivePadsUse: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipmentOtherProtectiveUse: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipmentReflectiveClothingUse: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipmentLightingUse: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipmentOtherPreventativeUse: FieldDefinition<OptionFieldModel>;
    };

    readonly alcoholDrugsSection: SectionDefinition<AlcoholDrugsSectionModel>;
    readonly alcoholDrugsFields: {
        readonly alcoholDrugsSuspectedUse: FieldDefinition<OptionFieldModel>;
        readonly alcoholDrugsAlcoholTestStatus: FieldDefinition<OptionFieldModel>;
        readonly alcoholDrugsAlcoholTestType: FieldDefinition<OptionFieldModel>;
        readonly alcoholDrugsBloodAlcoholContent: FieldDefinition<StringFieldModel>;
        readonly alcoholDrugsDrugTestStatus: FieldDefinition<OptionFieldModel>;
        readonly alcoholDrugsDrugTestType: FieldDefinition<OptionFieldModel>;
        readonly alcoholDrugsDrugTestResult: FieldDefinition<OptionFieldModel>;
    };

    readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel>;
    readonly passengersFields: {
        readonly personNumber: FieldDefinition<StringFieldModel>;
        readonly unitNumber: FieldDefinition<StringFieldModel>;
        readonly firstName: FieldDefinition<StringFieldModel>;
        readonly middleInitial: FieldDefinition<StringFieldModel>;
        readonly lastName: FieldDefinition<StringFieldModel>;
        readonly address: FieldDefinition<StringFieldModel>;
        readonly city: FieldDefinition<StringFieldModel>;
        readonly state: FieldDefinition<OptionFieldModel>;
        readonly zipCode: FieldDefinition<StringFieldModel>;
        readonly dateOfBirth: FieldDefinition<StringFieldModel>;
        readonly injuryStatus: FieldDefinition<OptionFieldModel>;
        readonly sex: FieldDefinition<OptionFieldModel>;
        readonly race: FieldDefinition<StringFieldModel>;
        readonly seatingLocation: FieldDefinition<StringFieldModel>;
        readonly ejection: FieldDefinition<OptionFieldModel>;
        readonly medicalFacilityTransport: FieldDefinition<OptionFieldModel>;
        readonly airBagDeployment: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipment: FieldDefinition<OptionFieldModel>;
        readonly restraintDevice: FieldDefinition<OptionFieldModel>;
        readonly headInjury: FieldDefinition<OptionFieldModel>;
    };

    readonly personOfficerSection: SectionDefinition<PersonOfficerSectionModel>;
    readonly personOfficerFields: {
        readonly personOfficerName: FieldDefinition<StringFieldModel>;
        readonly personOfficerRank: FieldDefinition<StringFieldModel>;
        readonly personOfficerCjaNumber: FieldDefinition<StringFieldModel>;
        readonly personOfficerInternalAgency: FieldDefinition<StringFieldModel>;
    };

    readonly unitHeaderSection: SectionDefinition<UnitHeaderSectionModel>;
    readonly unitHeaderFields: {
        readonly unitHeaderUnitNumber: FieldDefinition<StringFieldModel>;
        readonly unitHeaderFr10Number: FieldDefinition<StringFieldModel>;
        readonly unitHeaderCrashReportNumber: FieldDefinition<StringFieldModel>;
        readonly unitHeaderUnitId: FieldDefinition<HiddenFieldModel>;
    };

    readonly vehicleSection: SectionDefinition<VehicleSectionModel>;
    readonly vehicleFields: {
        readonly vehicleStatus: FieldDefinition<OptionFieldModel>;
        readonly vehiclePlateNumber: FieldDefinition<StringFieldModel>;
        readonly vehicleState: FieldDefinition<OptionFieldModel>;
        readonly vehiclePlateExpires: FieldDefinition<StringFieldModel>;
        readonly vehicleIdentificationNumber: FieldDefinition<StringFieldModel>;
        readonly vehicleDamageExtent: FieldDefinition<OptionFieldModel>;
        readonly vehicleHitAndRun: FieldDefinition<OptionFieldModel>;
        readonly vehicleYear: FieldDefinition<NumberFieldModel>;
        readonly vehicleMake: FieldDefinition<OptionFieldModel>;
        readonly vehicleModel: FieldDefinition<OptionFieldModel>;
        readonly vehicleBodyType: FieldDefinition<StringFieldModel>;
        readonly vehicleOccupantCount: FieldDefinition<NumberFieldModel>;
    };

    readonly insuranceSection: SectionDefinition<InsuranceSectionModel>;
    readonly insuranceFields: {
        readonly insuranceCompany: FieldDefinition<StringFieldModel>;
        readonly insuranceCdlRequired: FieldDefinition<OptionFieldModel>;
        readonly insuranceTowed: FieldDefinition<OptionFieldModel>;
        readonly insuranceTowedBy: FieldDefinition<StringFieldModel>;
        readonly insuranceEstimatedDamage: FieldDefinition<StringFieldModel>;
    };

    readonly ownerSection: SectionDefinition<OwnerSectionModel>;
    readonly ownerFields: {
        readonly ownerFirstName: FieldDefinition<StringFieldModel>;
        readonly ownerMiddleName: FieldDefinition<StringFieldModel>;
        readonly ownerLastName: FieldDefinition<StringFieldModel>;
        readonly ownerAddress: FieldDefinition<StringFieldModel>;
        readonly ownerCity: FieldDefinition<StringFieldModel>;
        readonly ownerState: FieldDefinition<OptionFieldModel>;
        readonly ownerZipCode: FieldDefinition<StringFieldModel>;
        readonly ownerDriverLicenseNumber: FieldDefinition<StringFieldModel>;
    };

    readonly travelSection: SectionDefinition<TravelSectionModel>;
    readonly travelFields: {
        readonly travelDirection: FieldDefinition<OptionFieldModel>;
        readonly travelSpeedRelated: FieldDefinition<OptionFieldModel>;
        readonly travelEstimatedSpeed: FieldDefinition<StringFieldModel>;
        readonly travelSpeedLimit: FieldDefinition<StringFieldModel>;
    };

    readonly damageSection: SectionDefinition<DamageSectionModel>;
    readonly damageFields: {
        readonly damageInitialPointOfContact: FieldDefinition<OptionFieldModel>;
        readonly damageAreaOne: FieldDefinition<OptionFieldModel>;
        readonly damageAreaTwo: FieldDefinition<OptionFieldModel>;
        readonly damageAreaThree: FieldDefinition<OptionFieldModel>;
        readonly damageAreaFour: FieldDefinition<OptionFieldModel>;
        readonly damageAreaFive: FieldDefinition<OptionFieldModel>;
        readonly damageAreaSix: FieldDefinition<OptionFieldModel>;
        readonly damageAreaSeven: FieldDefinition<OptionFieldModel>;
        readonly damageAreaEight: FieldDefinition<OptionFieldModel>;
        readonly damageAreaNine: FieldDefinition<OptionFieldModel>;
        readonly damageAreaTen: FieldDefinition<OptionFieldModel>;
        readonly damageAreaEleven: FieldDefinition<OptionFieldModel>;
        readonly damageAreaTwelve: FieldDefinition<OptionFieldModel>;
    };

    readonly unitTypeSection: SectionDefinition<UnitTypeSectionModel>;
    readonly unitTypeFields: {
        readonly unitTypeUnit: FieldDefinition<OptionFieldModel>;
        readonly unitTypeEmergencyVehicleUse: FieldDefinition<OptionFieldModel>;
        readonly unitTypeSpecialFunction: FieldDefinition<OptionFieldModel>;
    };

    readonly eventsSection: SectionDefinition<EventsSectionModel>;
    readonly eventsFields: {
        readonly eventsMostHarmful: FieldDefinition<OptionFieldModel>;
        readonly eventsSequenceFirst: FieldDefinition<OptionFieldModel>;
        readonly eventsSequenceSecond: FieldDefinition<OptionFieldModel>;
        readonly eventsSequenceThird: FieldDefinition<OptionFieldModel>;
        readonly eventsSequenceFourth: FieldDefinition<OptionFieldModel>;
    };

    readonly roadwaySection: SectionDefinition<RoadwaySectionModel>;
    readonly roadwayFields: {
        readonly roadwayGrade: FieldDefinition<OptionFieldModel>;
        readonly roadwayAlignment: FieldDefinition<OptionFieldModel>;
        readonly roadwayVehicleActionPriorToImpact: FieldDefinition<OptionFieldModel>;
        readonly roadwayTrafficControlDeviceFirst: FieldDefinition<OptionFieldModel>;
        readonly roadwayTrafficControlDeviceSecond: FieldDefinition<OptionFieldModel>;
        readonly roadwayTrafficControlDeviceThird: FieldDefinition<OptionFieldModel>;
        readonly roadwayTrafficControlDeviceFourth: FieldDefinition<OptionFieldModel>;
        readonly roadwayVehicleContributingCircumstances: FieldDefinition<OptionFieldModel>;
    };

    readonly violationsSection: SectionDefinition<ViolationsSectionModel>;
    readonly violationsFields: {
        readonly violationOneStatuteNumber: FieldDefinition<StringFieldModel>;
        readonly violationOneCharge: FieldDefinition<StringFieldModel>;
        readonly violationOneTicketNumber: FieldDefinition<StringFieldModel>;
        readonly violationTwoStatuteNumber: FieldDefinition<StringFieldModel>;
        readonly violationTwoCharge: FieldDefinition<StringFieldModel>;
        readonly violationTwoTicketNumber: FieldDefinition<StringFieldModel>;
    };

    readonly unitOfficerSection: SectionDefinition<UnitOfficerSectionModel>;
    readonly unitOfficerFields: {
        readonly unitOfficerName: FieldDefinition<StringFieldModel>;
        readonly unitOfficerRank: FieldDefinition<StringFieldModel>;
        readonly unitOfficerCjaNumber: FieldDefinition<StringFieldModel>;
        readonly unitOfficerInternalAgency: FieldDefinition<StringFieldModel>;
    };

    readonly narrativeHeaderSection: SectionDefinition<NarrativeHeaderSectionModel>;
    readonly narrativeHeaderFields: {
        readonly narrativeHeaderInternalAgencyCode: FieldDefinition<StringFieldModel>;
        readonly narrativeHeaderCrashReportNumber: FieldDefinition<StringFieldModel>;
    };

    readonly narrativeSection: SectionDefinition<NarrativeSectionModel>;
    readonly narrativeFields: {
        readonly narrativeText: FieldDefinition<StringFieldModel>;
        readonly narrativeAmendedOrCorrectedNotes: FieldDefinition<StringFieldModel>;
    };

    readonly diagramSection: SectionDefinition<DiagramSectionModel>;
    readonly diagramFields: {
        readonly diagramContent: FieldDefinition<ExternalFieldModel>;
    };

    readonly additionalPassengersSection: SectionCollectionDefinition<AdditionalPassengersSectionModel>;
    readonly additionalPassengersFields: {
        readonly personNumber: FieldDefinition<StringFieldModel>;
        readonly unitNumber: FieldDefinition<StringFieldModel>;
        readonly firstName: FieldDefinition<StringFieldModel>;
        readonly middleInitial: FieldDefinition<StringFieldModel>;
        readonly lastName: FieldDefinition<StringFieldModel>;
        readonly address: FieldDefinition<StringFieldModel>;
        readonly city: FieldDefinition<StringFieldModel>;
        readonly state: FieldDefinition<OptionFieldModel>;
        readonly zipCode: FieldDefinition<StringFieldModel>;
        readonly dateOfBirth: FieldDefinition<StringFieldModel>;
        readonly injuryStatus: FieldDefinition<OptionFieldModel>;
        readonly sex: FieldDefinition<OptionFieldModel>;
        readonly race: FieldDefinition<StringFieldModel>;
        readonly seatingLocation: FieldDefinition<StringFieldModel>;
        readonly ejection: FieldDefinition<OptionFieldModel>;
        readonly medicalFacilityTransport: FieldDefinition<OptionFieldModel>;
        readonly airBagDeployment: FieldDefinition<OptionFieldModel>;
        readonly safetyEquipment: FieldDefinition<OptionFieldModel>;
        readonly restraintDevice: FieldDefinition<OptionFieldModel>;
        readonly headInjury: FieldDefinition<OptionFieldModel>;
    };

    readonly narrativeOfficerSection: SectionDefinition<NarrativeOfficerSectionModel>;
    readonly narrativeOfficerFields: {
        readonly narrativeOfficerName: FieldDefinition<StringFieldModel>;
        readonly narrativeOfficerRank: FieldDefinition<StringFieldModel>;
        readonly narrativeOfficerCjaNumber: FieldDefinition<StringFieldModel>;
        readonly narrativeOfficerInternalAgency: FieldDefinition<StringFieldModel>;
    };

    /** A person page points at its unit: every person has one, and the two are added and removed together. */
    readonly personUnitLink: IPageLink;

    /** What the boxes do as other answers change. */
    readonly behaviorCollection: BehaviorCollection;
    readonly ruleCollection: RuleCollection;
}

/** Represents the schema definition for the SC TR-310 traffic collision report, defining its pages, sections, and fields. */
export class TR310FormSchema extends Schema implements ITR310FormSchema {
    readonly formDefinition: FormDefinition<TR310FormModel> = DefinitionFactory.form<TR310FormModel>("tr310-form", TR310FormModel, this);

    readonly collisionPage: PageDefinition<CollisionPageModel> = DefinitionFactory.page<CollisionPageModel>("collision-page", this.formDefinition, CollisionPageModel, { title: "Collision" });

    readonly headerSection: SectionDefinition<HeaderSectionModel> = DefinitionFactory.section<HeaderSectionModel>("header-section", this.collisionPage, HeaderSectionModel);
    readonly headerFields = defineFields(this.headerSection, {
        headerPageNumber: { label: "Page #", ctor: StringFieldModel, numberedBy: "form" },
        headerPageCount: { label: "Of", ctor: StringFieldModel, numberedBy: "form" },
        headerVersion: { label: "Ver", ctor: StringFieldModel },
        headerUnitCount: { label: "# of Units", ctor: NumberFieldModel, numberedBy: "form" },
        headerCrashReportNumber: { label: "SCDPS Crash Report Number", ctor: StringFieldModel, numberedBy: "host" },
        headerAmended: { label: "Amended", ctor: StringFieldModel },
        headerCorrected: { label: "Corrected", ctor: StringFieldModel },
        headerOfficerNotifiedDate: { label: "Officer Notified", ctor: StringFieldModel },
        headerOfficerNotifiedTime: { label: "Notified Time", ctor: StringFieldModel },
        headerOfficerArrivedDate: { label: "Officer Arrived", ctor: StringFieldModel },
        headerOfficerArrivedTime: { label: "Arrived Time", ctor: StringFieldModel },
        headerRoadwayClearedDate: { label: "Roadway Cleared", ctor: StringFieldModel },
        headerRoadwayClearedTime: { label: "Cleared Time", ctor: StringFieldModel }
    });

    readonly collisionSection: SectionDefinition<CollisionSectionModel> = DefinitionFactory.section<CollisionSectionModel>("collision-section", this.collisionPage, CollisionSectionModel);
    readonly collisionFields = defineFields(this.collisionSection, {
        collisionDate: { label: "Date", ctor: StringFieldModel },
        collisionTime: { label: "Time", ctor: StringFieldModel },
        collisionCounty: { label: "County", ctor: OptionFieldModel },
        collisionCityOrTown: { label: "In City/Town Name", ctor: StringFieldModel, dictationNames: ["city", "town"] },
        collisionSecondaryCrash: { label: "Secondary Crash?", ctor: OptionFieldModel },
        collisionPrivatePropertyCollision: { label: "Private Property Collision", ctor: OptionFieldModel, dictationNames: ["private property"] },
        collisionTotalDamageOverThreshold: { label: "Total Damage in Collision $1000 or More", ctor: OptionFieldModel, dictationNames: ["total damage"] },
        collisionPicturesTaken: { label: "Crash Information (Check if Pictures Taken)", ctor: BooleanFieldModel, dictationNames: ["pictures", "pictures taken"] }
    });

    readonly routeSection: SectionDefinition<RouteSectionModel> = DefinitionFactory.section<RouteSectionModel>("route-section", this.collisionPage, RouteSectionModel, { dictationName: "route" });
    readonly routeFields = defineFields(this.routeSection, {
        routeCategory: { label: "Category", ctor: StringFieldModel },
        routeAuxiliary: { label: "Auxiliary", ctor: StringFieldModel },
        routeNumber: { label: "Route #", ctor: StringFieldModel },
        routeName: { label: "Route Name", ctor: StringFieldModel },
        routeRailroadId: { label: "R.R. ID", ctor: StringFieldModel, dictationNames: ["railroad", "railroad id"] },
        routeLaneNumber: { label: "Lane #", ctor: StringFieldModel },
        routeLaneCount: { label: "Of", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["lane count", "lanes"] },
        routeDistanceOffsetMiles: { label: "Miles", ctor: StringFieldModel },
        routeDistanceOffsetFeet: { label: "Feet", ctor: StringFieldModel },
        routeDirection: { label: "Direction", ctor: StringFieldModel }
    });

    readonly baseIntersectionSection: SectionDefinition<BaseIntersectionSectionModel> = DefinitionFactory.section<BaseIntersectionSectionModel>("base-intersection-section", this.collisionPage, BaseIntersectionSectionModel, { dictationName: "base intersection" });
    readonly baseIntersectionFields = defineFields(this.baseIntersectionSection, {
        baseIntersectionCategory: { label: "Category", ctor: StringFieldModel },
        baseIntersectionAuxiliary: { label: "Auxiliary", ctor: StringFieldModel },
        baseIntersectionRouteNumber: { label: "Route #", ctor: StringFieldModel },
        baseIntersectionRouteName: { label: "Route Name", ctor: StringFieldModel }
    });

    readonly secondIntersectionSection: SectionDefinition<SecondIntersectionSectionModel> = DefinitionFactory.section<SecondIntersectionSectionModel>("second-intersection-section", this.collisionPage, SecondIntersectionSectionModel, { dictationName: "second intersection" });
    readonly secondIntersectionFields = defineFields(this.secondIntersectionSection, {
        secondIntersectionCategory: { label: "Category", ctor: StringFieldModel },
        secondIntersectionAuxiliary: { label: "Auxiliary", ctor: StringFieldModel },
        secondIntersectionRouteNumber: { label: "Route #", ctor: StringFieldModel },
        secondIntersectionRouteName: { label: "Route Name", ctor: StringFieldModel }
    });

    readonly coordinatesSection: SectionDefinition<CoordinatesSectionModel> = DefinitionFactory.section<CoordinatesSectionModel>("coordinates-section", this.collisionPage, CoordinatesSectionModel);
    readonly coordinatesFields = defineFields(this.coordinatesSection, {
        coordinatesLatitude: { label: "LATITUDE (Between 32.01 & 35.22)", ctor: StringFieldModel, dictationNames: ["latitude"] },
        coordinatesLongitude: { label: "LONGITUDE (Between -83.38 & -78.5)", ctor: StringFieldModel, dictationNames: ["longitude"] }
    });

    readonly trafficwaySection: SectionDefinition<TrafficwaySectionModel> = DefinitionFactory.section<TrafficwaySectionModel>("trafficway-section", this.collisionPage, TrafficwaySectionModel);
    readonly trafficwayFields = defineFields(this.trafficwaySection, {
        trafficwayDirection: { label: "Trafficway Direction", ctor: OptionFieldModel },
        trafficwayDivided: { label: "Trafficway Divided", ctor: OptionFieldModel }
    });

    readonly barrierSection: SectionDefinition<BarrierSectionModel> = DefinitionFactory.section<BarrierSectionModel>("barrier-section", this.collisionPage, BarrierSectionModel);
    readonly barrierFields = defineFields(this.barrierSection, {
        barrierType: { label: "Barrier Type", ctor: OptionFieldModel },
        barrierIntersectionType: { label: "Type of Intersection", ctor: OptionFieldModel }
    });

    readonly conditionsSection: SectionDefinition<ConditionsSectionModel> = DefinitionFactory.section<ConditionsSectionModel>("conditions-section", this.collisionPage, ConditionsSectionModel);
    readonly conditionsFields = defineFields(this.conditionsSection, {
        conditionsLight: { label: "Light Condition", ctor: OptionFieldModel },
        conditionsWeatherFirst: { label: "Weather Condition 1", ctor: OptionFieldModel },
        conditionsWeatherSecond: { label: "Weather Condition 2", ctor: OptionFieldModel },
        conditionsRoadSurface: { label: "Road Surface Condition", ctor: OptionFieldModel },
        conditionsMannerOfCollision: { label: "Manner of Collision", ctor: OptionFieldModel }
    });

    readonly harmfulEventSection: SectionDefinition<HarmfulEventSectionModel> = DefinitionFactory.section<HarmfulEventSectionModel>("harmful-event-section", this.collisionPage, HarmfulEventSectionModel);
    readonly harmfulEventFields = defineFields(this.harmfulEventSection, {
        harmfulEventFirst: { label: "First Harmful Event", ctor: OptionFieldModel },
        harmfulEventLocation: { label: "First Harmful Event Location", ctor: OptionFieldModel }
    });

    readonly junctionSection: SectionDefinition<JunctionSectionModel> = DefinitionFactory.section<JunctionSectionModel>("junction-section", this.collisionPage, JunctionSectionModel);
    readonly junctionFields = defineFields(this.junctionSection, {
        junctionRelation: { label: "Relation to Junction", ctor: OptionFieldModel },
        junctionContributingFactorFirst: { label: "Contributing Factor - Roadway/Environment 1", ctor: OptionFieldModel, dictationNames: ["contributing factor 1"] },
        junctionContributingFactorSecond: { label: "Contributing Factor - Roadway/Environment 2", ctor: OptionFieldModel, dictationNames: ["contributing factor 2"] },
        junctionSchoolBusRelated: { label: "School Bus Related", ctor: OptionFieldModel }
    });

    readonly workZoneSection: SectionDefinition<WorkZoneSectionModel> = DefinitionFactory.section<WorkZoneSectionModel>("work-zone-section", this.collisionPage, WorkZoneSectionModel);
    readonly workZoneFields = defineFields(this.workZoneSection, {
        workZoneRelated: { label: "Work Zone Related", ctor: OptionFieldModel },
        workZoneCrashLocation: { label: "Crash in Work Zone", ctor: OptionFieldModel },
        workZoneType: { label: "Type of Work Zone", ctor: OptionFieldModel },
        workZoneWorkerPresent: { label: "Worker Present", ctor: OptionFieldModel },
        workZoneLawEnforcement: { label: "Law Enforcement in Work Zone", ctor: OptionFieldModel }
    });

    // three rows, matching the three the paper form prints
    readonly witnessSection: SectionCollectionDefinition<WitnessSectionModel> = DefinitionFactory.sectionCollection<WitnessSectionModel>("witness-section", this.collisionPage, WitnessSectionModel, 3, { dictationName: "witness" });
    readonly witnessFields = defineFields(this.witnessSection, {
        type: { label: "W/P", ctor: StringFieldModel, dictationNames: ["type"] },
        firstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        middleInitial: { label: "MI", ctor: StringFieldModel, dictationNames: ["middle initial"], personal: "person" },
        lastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        address: { label: "Address", ctor: StringFieldModel, personal: "address" },
        city: { label: "City", ctor: StringFieldModel, personal: "address" },
        state: { label: "State", ctor: OptionFieldModel, personal: "address" },
        zipCode: { label: "Zip Code", ctor: StringFieldModel, personal: "address" },
        telephone: { label: "Telephone", ctor: StringFieldModel, personal: "person" },
        propertyDamageAmount: { label: "Prop. Dmg. Amount", ctor: StringFieldModel, dictationNames: ["damage amount", "property damage amount"] },
        propertyDamageDescription: { label: "Prop. Dmg. Description", ctor: StringFieldModel, dictationNames: ["damage description", "property damage description"] }
    });

    readonly collisionOfficerSection: SectionDefinition<CollisionOfficerSectionModel> = DefinitionFactory.section<CollisionOfficerSectionModel>("collision-officer-section", this.collisionPage, CollisionOfficerSectionModel);
    readonly collisionOfficerFields = defineFields(this.collisionOfficerSection, {
        collisionOfficerName: { label: "Investigating Officer", ctor: StringFieldModel },
        collisionOfficerRank: { label: "Rank", ctor: StringFieldModel },
        collisionOfficerCjaNumber: { label: "CJA #", ctor: StringFieldModel },
        collisionOfficerJurisdiction: { label: "Jurisdiction Code / Name", ctor: StringFieldModel, dictationNames: ["jurisdiction"] },
        collisionOfficerReviewerName: { label: "Reviewer's Name", ctor: StringFieldModel, dictationNames: ["reviewer", "reviewer name"] },
        collisionOfficerReviewerRank: { label: "Rank", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["reviewer rank"] },
        collisionOfficerReviewDate: { label: "Review Date", ctor: StringFieldModel },
        collisionOfficerInternalAgency: { label: "Internal Agency", ctor: StringFieldModel }
    });

    readonly personPage: PageDefinition<PersonPageModel> = DefinitionFactory.page<PersonPageModel>("person-page", this.formDefinition, PersonPageModel, { isRepeating: true, title: "Person" });

    readonly personHeaderSection: SectionDefinition<PersonHeaderSectionModel> = DefinitionFactory.section<PersonHeaderSectionModel>("person-header-section", this.personPage, PersonHeaderSectionModel);
    readonly personHeaderFields = defineFields(this.personHeaderSection, {
        personHeaderPersonNumber: { label: "Person #", ctor: StringFieldModel, numberedBy: "form" },
        personHeaderUnitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        personHeaderPersonType: { label: "Person Type", ctor: OptionFieldModel },
        // the collision header's, copied
        personHeaderCrashReportNumber: { label: "SCDPS Crash Report Number", ctor: StringFieldModel, numberedBy: "form" },
        // stamped once in PersonPageModel.initialize() so a person keeps the same id across every save
        personHeaderPersonId: { label: "Person Id", ctor: HiddenFieldModel },
        // the unit this person belongs to: that unit page's own unitHeaderUnitId
        personHeaderUnitId: { label: "Unit Link", ctor: HiddenFieldModel }
    });

    readonly personSection: SectionDefinition<PersonSectionModel> = DefinitionFactory.section<PersonSectionModel>("person-section", this.personPage, PersonSectionModel, { dictationName: "person" });
    readonly personFields = defineFields(this.personSection, {
        personFirstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        personMiddleName: { label: "MI", ctor: StringFieldModel, dictationNames: ["middle initial"], personal: "person" },
        personLastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        personPhoneNumber: { label: "Phone Number", ctor: StringFieldModel, personal: "person" },
        personContributedTo: { label: "Contributed To", ctor: OptionFieldModel },
        personDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel, personal: "person" },
        personAddress: { label: "Current Address (Number and Street)", ctor: StringFieldModel, dictationNames: ["address"], personal: "address" },
        personCity: { label: "City", ctor: StringFieldModel, personal: "address" },
        personState: { label: "State", ctor: OptionFieldModel, personal: "address" },
        personZipCode: { label: "Zip Code", ctor: StringFieldModel, personal: "address" },
        personSex: { label: "Sex", ctor: OptionFieldModel },
        personRace: { label: "Race", ctor: StringFieldModel }
    });

    readonly driverLicenseSection: SectionDefinition<DriverLicenseSectionModel> = DefinitionFactory.section<DriverLicenseSectionModel>("driver-license-section", this.personPage, DriverLicenseSectionModel, { dictationName: "license" });
    readonly driverLicenseFields = defineFields(this.driverLicenseSection, {
        driverLicenseNumber: { label: "Driver License Number", ctor: StringFieldModel, dictationNames: ["license number"], personal: "person" },
        driverLicenseState: { label: "State", ctor: OptionFieldModel },
        driverLicenseClass: { label: "DL Class", ctor: StringFieldModel, dictationNames: ["class", "license class"] },
        driverLicenseJurisdiction: { label: "DL Jurisdiction", ctor: OptionFieldModel, dictationNames: ["license jurisdiction"] }
    });

    readonly driverActionsSection: SectionDefinition<DriverActionsSectionModel> = DefinitionFactory.section<DriverActionsSectionModel>("driver-actions-section", this.personPage, DriverActionsSectionModel);
    readonly driverActionsFields = defineFields(this.driverActionsSection, {
        driverActionsDistraction: { label: "Driver Distraction", ctor: OptionFieldModel },
        driverActionsFirst: { label: "1st", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["driver action 1"] },
        driverActionsSecond: { label: "2nd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["driver action 2"] },
        driverActionsThird: { label: "3rd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["driver action 3"] },
        driverActionsFourth: { label: "4th", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["driver action 4"] }
    });

    readonly occupantSection: SectionDefinition<OccupantSectionModel> = DefinitionFactory.section<OccupantSectionModel>("occupant-section", this.personPage, OccupantSectionModel);
    readonly occupantFields = defineFields(this.occupantSection, {
        occupantSeatingLocation: { label: "Person Seating Location-SL", ctor: StringFieldModel, dictationNames: ["seat", "seating location"] },
        occupantEjection: { label: "Ejection", ctor: OptionFieldModel },
        occupantMedicalFacilityTransport: { label: "Transported To Medical Facility", ctor: OptionFieldModel, dictationNames: ["transported"], personal: "medical" },
        occupantHeadInjury: { label: "Motorcycle/Moped Head Injury-HI", ctor: OptionFieldModel, dictationNames: ["head injury"], personal: "medical" },
        occupantAirBagDeployment: { label: "Air Bag Deployment-ABD", ctor: OptionFieldModel, dictationNames: ["air bag", "air bag deployment"] },
        occupantRestraintDevice: { label: "Restraint Device-RD", ctor: OptionFieldModel, dictationNames: ["restraint", "restraint device"] }
    });

    readonly nonMotoristSection: SectionDefinition<NonMotoristSectionModel> = DefinitionFactory.section<NonMotoristSectionModel>("non-motorist-section", this.personPage, NonMotoristSectionModel);
    readonly nonMotoristFields = defineFields(this.nonMotoristSection, {
        nonMotoristUnitType: { label: "Non-Motorist Unit Type", ctor: OptionFieldModel },
        nonMotoristDistraction: { label: "Non-Motorist Distraction", ctor: OptionFieldModel }
    });

    readonly injurySection: SectionDefinition<InjurySectionModel> = DefinitionFactory.section<InjurySectionModel>("injury-section", this.personPage, InjurySectionModel);
    readonly injuryFields = defineFields(this.injurySection, {
        injuryStatus: { label: "Injury Status", ctor: OptionFieldModel, personal: "medical" },
        injuryContributingActionFirst: { label: "1st", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["contributing action 1"] },
        injuryContributingActionSecond: { label: "2nd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["contributing action 2"] },
        injuryActionPriorToImpact: { label: "Action Prior to Impact", ctor: OptionFieldModel }
    });

    readonly safetyEquipmentSection: SectionDefinition<SafetyEquipmentSectionModel> = DefinitionFactory.section<SafetyEquipmentSectionModel>("safety-equipment-section", this.personPage, SafetyEquipmentSectionModel);
    readonly safetyEquipmentFields = defineFields(this.safetyEquipmentSection, {
        safetyEquipmentHelmetUse: { label: "Helmet Use? (H)", ctor: OptionFieldModel, dictationNames: ["helmet"] },
        safetyEquipmentProtectivePadsUse: { label: "Protective Pads Use? (P)", ctor: OptionFieldModel, dictationNames: ["pads", "protective pads"] },
        safetyEquipmentOtherProtectiveUse: { label: "Other Protective Safety Equipment Use? (O)", ctor: OptionFieldModel, dictationNames: ["other protective"] },
        safetyEquipmentReflectiveClothingUse: { label: "Reflective Clothing Use? (R)", ctor: OptionFieldModel, dictationNames: ["reflective clothing"] },
        safetyEquipmentLightingUse: { label: "Lighting Use? (L)", ctor: OptionFieldModel, dictationNames: ["lighting"] },
        safetyEquipmentOtherPreventativeUse: { label: "Other Preventative Safety Equipment Use? (S)", ctor: OptionFieldModel, dictationNames: ["other preventative"] }
    });

    readonly alcoholDrugsSection: SectionDefinition<AlcoholDrugsSectionModel> = DefinitionFactory.section<AlcoholDrugsSectionModel>("alcohol-drugs-section", this.personPage, AlcoholDrugsSectionModel);
    readonly alcoholDrugsFields = defineFields(this.alcoholDrugsSection, {
        alcoholDrugsSuspectedUse: { label: "Suspects Use of", ctor: OptionFieldModel, dictationNames: ["suspected use"] },
        alcoholDrugsAlcoholTestStatus: { label: "Alcohol Test Status", ctor: OptionFieldModel },
        alcoholDrugsAlcoholTestType: { label: "Alcohol Test Type", ctor: OptionFieldModel },
        alcoholDrugsBloodAlcoholContent: { label: "BAC", ctor: StringFieldModel, dictationNames: ["blood alcohol", "blood alcohol content"], personal: "medical" },
        alcoholDrugsDrugTestStatus: { label: "Drug Test Status", ctor: OptionFieldModel },
        alcoholDrugsDrugTestType: { label: "Drug Test Type", ctor: OptionFieldModel },
        alcoholDrugsDrugTestResult: { label: "Drug Test Result", ctor: OptionFieldModel, personal: "medical" }
    });

    // four rows, matching the four the paper form prints; see PassengersSectionModel for why this is a collection, not a page
    readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel> = DefinitionFactory.sectionCollection<PassengersSectionModel>("passengers-section", this.personPage, PassengersSectionModel, 4, { dictationName: "passenger" });
    readonly passengersFields = defineFields(this.passengersSection, {
        personNumber: { label: "Person #", ctor: StringFieldModel, numberedBy: "form" },
        unitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        firstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        middleInitial: { label: "MI", ctor: StringFieldModel, dictationNames: ["middle initial"], personal: "person" },
        lastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        address: { label: "Address", ctor: StringFieldModel, personal: "address" },
        city: { label: "City", ctor: StringFieldModel, personal: "address" },
        state: { label: "State", ctor: OptionFieldModel, personal: "address" },
        zipCode: { label: "Zip Code", ctor: StringFieldModel, personal: "address" },
        dateOfBirth: { label: "DOB", ctor: StringFieldModel, dictationNames: ["date of birth"], personal: "person" },
        injuryStatus: { label: "INJ", ctor: OptionFieldModel, dictationNames: ["injury", "injury status"], personal: "medical" },
        sex: { label: "Sex", ctor: OptionFieldModel },
        race: { label: "Race", ctor: StringFieldModel },
        seatingLocation: { label: "SL", ctor: StringFieldModel, dictationNames: ["seat", "seating location"] },
        ejection: { label: "EJECT", ctor: OptionFieldModel, dictationNames: ["ejection"] },
        medicalFacilityTransport: { label: "TRANS", ctor: OptionFieldModel, dictationNames: ["transported"], personal: "medical" },
        airBagDeployment: { label: "ABD", ctor: OptionFieldModel, dictationNames: ["air bag"] },
        safetyEquipment: { label: "SE", ctor: OptionFieldModel, dictationNames: ["safety equipment"] },
        restraintDevice: { label: "RD", ctor: OptionFieldModel, dictationNames: ["restraint"] },
        headInjury: { label: "HI", ctor: OptionFieldModel, dictationNames: ["head injury"], personal: "medical" }
    });

    readonly personOfficerSection: SectionDefinition<PersonOfficerSectionModel> = DefinitionFactory.section<PersonOfficerSectionModel>("person-officer-section", this.personPage, PersonOfficerSectionModel);
    readonly personOfficerFields = defineFields(this.personOfficerSection, {
        personOfficerName: { label: "Investigating Officer", ctor: StringFieldModel },
        personOfficerRank: { label: "Rank", ctor: StringFieldModel },
        personOfficerCjaNumber: { label: "CJA #", ctor: StringFieldModel },
        personOfficerInternalAgency: { label: "Internal Agency", ctor: StringFieldModel }
    });

    readonly unitPage: PageDefinition<UnitPageModel> = DefinitionFactory.page<UnitPageModel>("unit-page", this.formDefinition, UnitPageModel, { isRepeating: true, title: "Unit" });

    readonly unitHeaderSection: SectionDefinition<UnitHeaderSectionModel> = DefinitionFactory.section<UnitHeaderSectionModel>("unit-header-section", this.unitPage, UnitHeaderSectionModel);
    readonly unitHeaderFields = defineFields(this.unitHeaderSection, {
        unitHeaderUnitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        // dealt by the host for each unit, as its page is created
        unitHeaderFr10Number: { label: "FR-10 #", ctor: StringFieldModel, numberedBy: "host" },
        // the collision header's, copied
        unitHeaderCrashReportNumber: { label: "SCDPS Crash Report Number", ctor: StringFieldModel, numberedBy: "form" },
        // stamped once in UnitPageModel.initialize() so a unit keeps the same id across every save
        unitHeaderUnitId: { label: "Unit Id", ctor: HiddenFieldModel }
    });

    readonly vehicleSection: SectionDefinition<VehicleSectionModel> = DefinitionFactory.section<VehicleSectionModel>("vehicle-section", this.unitPage, VehicleSectionModel);
    readonly vehicleFields = defineFields(this.vehicleSection, {
        vehicleStatus: { label: "Unit Status", ctor: OptionFieldModel },
        vehiclePlateNumber: { label: "Vehicle Plate Number", ctor: StringFieldModel, dictationNames: ["plate", "plate number", "tag"], personal: "vehicle" },
        vehicleState: { label: "State", ctor: OptionFieldModel },
        vehiclePlateExpires: { label: "Expires", ctor: StringFieldModel, dictationNames: ["plate expires"] },
        vehicleIdentificationNumber: { label: "VIN", ctor: StringFieldModel, dictationNames: ["vehicle identification number"], personal: "vehicle" },
        vehicleDamageExtent: { label: "Extent of Damage", ctor: OptionFieldModel },
        vehicleHitAndRun: { label: "Hit & Run", ctor: OptionFieldModel, dictationNames: ["hit and run"] },
        vehicleYear: { label: "Year", ctor: NumberFieldModel },
        vehicleMake: { label: "Make", ctor: OptionFieldModel },
        vehicleModel: { label: "Model", ctor: OptionFieldModel },
        vehicleBodyType: { label: "Body Type", ctor: StringFieldModel },
        vehicleOccupantCount: { label: "# Occupants", ctor: NumberFieldModel, dictationNames: ["occupants", "number of occupants"] }
    });

    readonly insuranceSection: SectionDefinition<InsuranceSectionModel> = DefinitionFactory.section<InsuranceSectionModel>("insurance-section", this.unitPage, InsuranceSectionModel);
    readonly insuranceFields = defineFields(this.insuranceSection, {
        insuranceCompany: { label: "Insurance Company (Driver)", ctor: StringFieldModel, dictationNames: ["insurance", "insurance company"], personal: "insurance" },
        insuranceCdlRequired: { label: "CDL Required", ctor: OptionFieldModel },
        insuranceTowed: { label: "Towed", ctor: OptionFieldModel },
        insuranceTowedBy: { label: "Towed By", ctor: StringFieldModel },
        insuranceEstimatedDamage: { label: "Est Damage", ctor: StringFieldModel, dictationNames: ["estimated damage"] }
    });

    readonly ownerSection: SectionDefinition<OwnerSectionModel> = DefinitionFactory.section<OwnerSectionModel>("owner-section", this.unitPage, OwnerSectionModel, { dictationName: "owner" });
    readonly ownerFields = defineFields(this.ownerSection, {
        ownerFirstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        ownerMiddleName: { label: "MI", ctor: StringFieldModel, dictationNames: ["middle initial"], personal: "person" },
        ownerLastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        ownerAddress: { label: "Address", ctor: StringFieldModel, personal: "address" },
        ownerCity: { label: "City", ctor: StringFieldModel, personal: "address" },
        ownerState: { label: "State", ctor: OptionFieldModel, personal: "address" },
        ownerZipCode: { label: "Zip Code", ctor: StringFieldModel, personal: "address" },
        ownerDriverLicenseNumber: { label: "Driver License Number", ctor: StringFieldModel, personal: "person" }
    });

    readonly travelSection: SectionDefinition<TravelSectionModel> = DefinitionFactory.section<TravelSectionModel>("travel-section", this.unitPage, TravelSectionModel);
    readonly travelFields = defineFields(this.travelSection, {
        travelDirection: { label: "Vehicle Traveling", ctor: OptionFieldModel },
        travelSpeedRelated: { label: "Speed Related", ctor: OptionFieldModel },
        travelEstimatedSpeed: { label: "Est Speed", ctor: StringFieldModel, dictationNames: ["estimated speed"] },
        travelSpeedLimit: { label: "Speed Limit", ctor: StringFieldModel }
    });

    readonly damageSection: SectionDefinition<DamageSectionModel> = DefinitionFactory.section<DamageSectionModel>("damage-section", this.unitPage, DamageSectionModel);
    readonly damageFields = defineFields(this.damageSection, {
        damageInitialPointOfContact: { label: "Initial Point of Contact", ctor: OptionFieldModel },
        damageAreaOne: { label: "1", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 1"] },
        damageAreaTwo: { label: "2", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 2"] },
        damageAreaThree: { label: "3", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 3"] },
        damageAreaFour: { label: "4", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 4"] },
        damageAreaFive: { label: "5", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 5"] },
        damageAreaSix: { label: "6", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 6"] },
        damageAreaSeven: { label: "7", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 7"] },
        damageAreaEight: { label: "8", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 8"] },
        damageAreaNine: { label: "9", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 9"] },
        damageAreaTen: { label: "10", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 10"] },
        damageAreaEleven: { label: "11", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 11"] },
        damageAreaTwelve: { label: "12", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["area 12"] }
    });

    readonly unitTypeSection: SectionDefinition<UnitTypeSectionModel> = DefinitionFactory.section<UnitTypeSectionModel>("unit-type-section", this.unitPage, UnitTypeSectionModel);
    readonly unitTypeFields = defineFields(this.unitTypeSection, {
        unitTypeUnit: { label: "Unit Type", ctor: OptionFieldModel },
        unitTypeEmergencyVehicleUse: { label: "Emergency Vehicle Use", ctor: OptionFieldModel },
        unitTypeSpecialFunction: { label: "Special Function of Motor Vehicle", ctor: OptionFieldModel }
    });

    readonly eventsSection: SectionDefinition<EventsSectionModel> = DefinitionFactory.section<EventsSectionModel>("events-section", this.unitPage, EventsSectionModel);
    readonly eventsFields = defineFields(this.eventsSection, {
        eventsMostHarmful: { label: "Most Harmful Event", ctor: OptionFieldModel },
        eventsSequenceFirst: { label: "1st", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["sequence 1"] },
        eventsSequenceSecond: { label: "2nd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["sequence 2"] },
        eventsSequenceThird: { label: "3rd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["sequence 3"] },
        eventsSequenceFourth: { label: "4th", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["sequence 4"] }
    });

    readonly roadwaySection: SectionDefinition<RoadwaySectionModel> = DefinitionFactory.section<RoadwaySectionModel>("roadway-section", this.unitPage, RoadwaySectionModel);
    readonly roadwayFields = defineFields(this.roadwaySection, {
        roadwayGrade: { label: "Roadway Grade", ctor: OptionFieldModel },
        roadwayAlignment: { label: "Alignment", ctor: OptionFieldModel },
        roadwayVehicleActionPriorToImpact: { label: "Vehicle Action Prior to Impact", ctor: OptionFieldModel },
        roadwayTrafficControlDeviceFirst: { label: "1st", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["traffic control 1"] },
        roadwayTrafficControlDeviceSecond: { label: "2nd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["traffic control 2"] },
        roadwayTrafficControlDeviceThird: { label: "3rd", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["traffic control 3"] },
        roadwayTrafficControlDeviceFourth: { label: "4th", ctor: OptionFieldModel, dictationLabel: false, dictationNames: ["traffic control 4"] },
        roadwayVehicleContributingCircumstances: { label: "Vehicle Contributing Circumstances", ctor: OptionFieldModel }
    });

    readonly violationsSection: SectionDefinition<ViolationsSectionModel> = DefinitionFactory.section<ViolationsSectionModel>("violations-section", this.unitPage, ViolationsSectionModel);
    readonly violationsFields = defineFields(this.violationsSection, {
        violationOneStatuteNumber: { label: "SC Statute Number", ctor: StringFieldModel, dictationNames: ["statute", "statute number"] },
        violationOneCharge: { label: "Charge", ctor: StringFieldModel },
        violationOneTicketNumber: { label: "Ticket #", ctor: StringFieldModel },
        violationTwoStatuteNumber: { label: "SC Statute Number", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["second statute"] },
        violationTwoCharge: { label: "Charge", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["second charge"] },
        violationTwoTicketNumber: { label: "Ticket #", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["second ticket number"] }
    });

    readonly unitOfficerSection: SectionDefinition<UnitOfficerSectionModel> = DefinitionFactory.section<UnitOfficerSectionModel>("unit-officer-section", this.unitPage, UnitOfficerSectionModel);
    readonly unitOfficerFields = defineFields(this.unitOfficerSection, {
        unitOfficerName: { label: "Investigating Officer", ctor: StringFieldModel },
        unitOfficerRank: { label: "Rank", ctor: StringFieldModel },
        unitOfficerCjaNumber: { label: "CJA #", ctor: StringFieldModel },
        unitOfficerInternalAgency: { label: "Internal Agency", ctor: StringFieldModel }
    });

    readonly narrativePage: PageDefinition<NarrativePageModel> = DefinitionFactory.page<NarrativePageModel>("narrative-page", this.formDefinition, NarrativePageModel, { title: "Narrative" });

    readonly narrativeHeaderSection: SectionDefinition<NarrativeHeaderSectionModel> = DefinitionFactory.section<NarrativeHeaderSectionModel>("narrative-header-section", this.narrativePage, NarrativeHeaderSectionModel);
    readonly narrativeHeaderFields = defineFields(this.narrativeHeaderSection, {
        narrativeHeaderInternalAgencyCode: { label: "Internal Agency Code", ctor: StringFieldModel },
        // the collision header's, copied
        narrativeHeaderCrashReportNumber: { label: "SCDPS Crash Report Number", ctor: StringFieldModel, numberedBy: "form" }
    });

    readonly narrativeSection: SectionDefinition<NarrativeSectionModel> = DefinitionFactory.section<NarrativeSectionModel>("narrative-section", this.narrativePage, NarrativeSectionModel);
    readonly narrativeFields = defineFields(this.narrativeSection, {
        // free text, kept as written
        narrativeText: { label: "Narrative", ctor: StringFieldModel, personal: "narrative", textCase: "none" },
        narrativeAmendedOrCorrectedNotes: { label: "Amended or Corrected Notes", ctor: StringFieldModel, personal: "narrative", textCase: "none" }
    });

    readonly diagramSection: SectionDefinition<DiagramSectionModel> = DefinitionFactory.section<DiagramSectionModel>("diagram-section", this.narrativePage, DiagramSectionModel);
    readonly diagramFields = defineFields(this.diagramSection, {
        // it can show anything the narrative tells, so it is withheld with it
        diagramContent: { label: "Diagram", ctor: ExternalFieldModel, personal: "narrative" }
    });

    // four rows, matching the four the paper form prints, exactly like the person page's own passenger rows
    readonly additionalPassengersSection: SectionCollectionDefinition<AdditionalPassengersSectionModel> = DefinitionFactory.sectionCollection<AdditionalPassengersSectionModel>("additional-passengers-section", this.narrativePage, AdditionalPassengersSectionModel, 4, { dictationName: "passenger" });
    readonly additionalPassengersFields = defineFields(this.additionalPassengersSection, {
        personNumber: { label: "Person #", ctor: StringFieldModel, numberedBy: "form" },
        // the overflow rows' unit can't be told from where they sit, so the officer types it, and a typed one says someone is there
        unitNumber: { label: "Unit #", ctor: StringFieldModel },
        firstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        middleInitial: { label: "MI", ctor: StringFieldModel, dictationNames: ["middle initial"], personal: "person" },
        lastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        address: { label: "Address", ctor: StringFieldModel, personal: "address" },
        city: { label: "City", ctor: StringFieldModel, personal: "address" },
        state: { label: "State", ctor: OptionFieldModel, personal: "address" },
        zipCode: { label: "Zip Code", ctor: StringFieldModel, personal: "address" },
        dateOfBirth: { label: "DOB", ctor: StringFieldModel, dictationNames: ["date of birth"], personal: "person" },
        injuryStatus: { label: "INJ", ctor: OptionFieldModel, dictationNames: ["injury", "injury status"], personal: "medical" },
        sex: { label: "Sex", ctor: OptionFieldModel },
        race: { label: "Race", ctor: StringFieldModel },
        seatingLocation: { label: "SL", ctor: StringFieldModel, dictationNames: ["seat", "seating location"] },
        ejection: { label: "EJECT", ctor: OptionFieldModel, dictationNames: ["ejection"] },
        medicalFacilityTransport: { label: "TRANS", ctor: OptionFieldModel, dictationNames: ["transported"], personal: "medical" },
        airBagDeployment: { label: "ABD", ctor: OptionFieldModel, dictationNames: ["air bag"] },
        safetyEquipment: { label: "SE", ctor: OptionFieldModel, dictationNames: ["safety equipment"] },
        restraintDevice: { label: "RD", ctor: OptionFieldModel, dictationNames: ["restraint"] },
        headInjury: { label: "HI", ctor: OptionFieldModel, dictationNames: ["head injury"], personal: "medical" }
    });

    readonly narrativeOfficerSection: SectionDefinition<NarrativeOfficerSectionModel> = DefinitionFactory.section<NarrativeOfficerSectionModel>("narrative-officer-section", this.narrativePage, NarrativeOfficerSectionModel);
    readonly narrativeOfficerFields = defineFields(this.narrativeOfficerSection, {
        narrativeOfficerName: { label: "Investigating Officer", ctor: StringFieldModel },
        narrativeOfficerRank: { label: "Rank", ctor: StringFieldModel },
        narrativeOfficerCjaNumber: { label: "CJA #", ctor: StringFieldModel },
        narrativeOfficerInternalAgency: { label: "Internal Agency", ctor: StringFieldModel }
    });

    readonly personUnitLink: IPageLink = { from: this.personHeaderFields.personHeaderUnitId, isPaired: true, to: this.unitHeaderFields.unitHeaderUnitId };

    // declared last so that every field group above is initialized before the rules referencing them are built.
    readonly ruleCollection: RuleCollection = createRuleCollection(this);
    readonly behaviorCollection: BehaviorCollection = createBehaviorCollection(this);
}
