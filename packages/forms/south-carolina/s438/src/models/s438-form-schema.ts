import {
    defineFields,
    ISchema,
    BooleanFieldModel,
    DefinitionFactory,
    FieldDefinition,
    FormDefinition,
    NumberFieldModel,
    OptionFieldModel,
    PageDefinition,
    RuleCollection,
    Schema,
    SectionDefinition,
    StringFieldModel
} from "@forms/core";
import { S438FormModel } from "./s438-form";
import { createRuleCollection } from "./s438-rules";
import { FrontPageModel } from "./front-page/front-page";
import { NoticePageModel } from "./notice-page/notice-page";
import { HeaderSectionModel } from "./front-page/header-section";
import { ViolatorSectionModel } from "./front-page/violator-section";
import { VehicleSectionModel } from "./front-page/vehicle-section";
import { OwnerSectionModel } from "./front-page/owner-section";
import { CourtSectionModel } from "./front-page/court-section";
import { ViolationSectionModel } from "./front-page/violation-section";
import { ViolationLocationSectionModel } from "./front-page/violation-location-section";
import { ArrestingOfficerSectionModel } from "./front-page/arresting-officer-section";
import { FooterSectionModel } from "./front-page/footer-section";
import { TrialPageModel } from "./trial-page/trial-page";
import { TrialArrestingOfficerSectionModel } from "./trial-page/arresting-officer-section";
import { TrialCourtInformationSectionModel } from "./trial-page/court-information-section";
import { TrialCourtSectionModel } from "./trial-page/court-section";
import { TrialFooterSectionModel } from "./trial-page/footer-section";
import { TrialHeaderSectionModel } from "./trial-page/header-section";
import { TrialOwnerSectionModel } from "./trial-page/owner-section";
import { TrialVehicleSectionModel } from "./trial-page/vehicle-section";
import { TrialViolationLocationSectionModel } from "./trial-page/violation-location-section";
import { TrialViolationSectionModel } from "./trial-page/violation-section";
import { TrialViolatorSectionModel } from "./trial-page/violator-section";

export interface IS438FormSchema extends ISchema {
    readonly frontPage: PageDefinition<FrontPageModel>;

    readonly headerSection: SectionDefinition<HeaderSectionModel>;

    readonly violatorSection: SectionDefinition<ViolatorSectionModel>;
    readonly violatorFields: {
        readonly violatorFirstName: FieldDefinition<StringFieldModel>;
        readonly violatorMiddleName: FieldDefinition<StringFieldModel>;
        readonly violatorLastName: FieldDefinition<StringFieldModel>;
        readonly violatorStreetAddress: FieldDefinition<StringFieldModel>;
        readonly violatorCity: FieldDefinition<StringFieldModel>;
        readonly violatorState: FieldDefinition<OptionFieldModel>;
        readonly violatorZipCode: FieldDefinition<StringFieldModel>;
        readonly violatorDriverLicenseState: FieldDefinition<OptionFieldModel>;
        readonly violatorDriverLicenseNumber: FieldDefinition<StringFieldModel>;
        readonly violatorDriverLicenseClass: FieldDefinition<OptionFieldModel>;
        readonly violatorCommercialDriverLicenseYes: FieldDefinition<BooleanFieldModel>;
        readonly violatorCommercialDriverLicenseNo: FieldDefinition<BooleanFieldModel>;
        readonly violatorRace: FieldDefinition<OptionFieldModel>;
        readonly violatorSex: FieldDefinition<OptionFieldModel>;
        readonly violatorDateOfBirth: FieldDefinition<StringFieldModel>;
        readonly violatorHeight: FieldDefinition<StringFieldModel>;
        readonly violatorWeight: FieldDefinition<NumberFieldModel>;
        readonly violatorHairColor: FieldDefinition<OptionFieldModel>;
        readonly violatorEyeColor: FieldDefinition<OptionFieldModel>;
    };

    readonly vehicleSection: SectionDefinition<VehicleSectionModel>;
    readonly vehicleFields: {
        readonly vehicleLicenseNumber: FieldDefinition<StringFieldModel>;
        readonly vehicleLicenseState: FieldDefinition<OptionFieldModel>;
        readonly vehicleMake: FieldDefinition<OptionFieldModel>;
        readonly vehicleYear: FieldDefinition<NumberFieldModel>;
        readonly vehicleAuto: FieldDefinition<BooleanFieldModel>;
        readonly vehicleBicycle: FieldDefinition<BooleanFieldModel>;
        readonly vehicleCombination: FieldDefinition<BooleanFieldModel>;
        readonly vehicleCommercialVehicle: FieldDefinition<BooleanFieldModel>;
        readonly vehicleHazardousMaterials: FieldDefinition<BooleanFieldModel>;
        readonly vehicleMoped: FieldDefinition<BooleanFieldModel>;
        readonly vehicleMotorcycle: FieldDefinition<BooleanFieldModel>;
        readonly vehiclePedestrian: FieldDefinition<BooleanFieldModel>;
        readonly vehicleOther: FieldDefinition<BooleanFieldModel>;
    };

    readonly ownerSection: SectionDefinition<OwnerSectionModel>;
    readonly ownerFields: {
        readonly ownerFirstName: FieldDefinition<StringFieldModel>;
        readonly ownerMiddleName: FieldDefinition<StringFieldModel>;
        readonly ownerLastName: FieldDefinition<StringFieldModel>;
        readonly ownerStreetAddress: FieldDefinition<StringFieldModel>;
        readonly ownerCity: FieldDefinition<StringFieldModel>;
        readonly ownerState: FieldDefinition<OptionFieldModel>;
        readonly ownerZipCode: FieldDefinition<StringFieldModel>;
    };

    readonly courtSection: SectionDefinition<CourtSectionModel>;
    readonly courtFields: {
        readonly courtName: FieldDefinition<StringFieldModel>;
        readonly courtStreetAddress: FieldDefinition<StringFieldModel>;
        readonly courtDateOfTrial: FieldDefinition<StringFieldModel>;
        readonly courtTimeOfTrial: FieldDefinition<StringFieldModel>;
        readonly courtCity: FieldDefinition<StringFieldModel>;
        readonly courtState: FieldDefinition<OptionFieldModel>;
        readonly courtZipCode: FieldDefinition<StringFieldModel>;
    };

    readonly violationSection: SectionDefinition<ViolationSectionModel>;
    readonly violationFields: {
        readonly violationSectionNumber: FieldDefinition<StringFieldModel>;
        readonly violationDescription: FieldDefinition<StringFieldModel>;
        readonly violationCourtAppearanceRequiredYes: FieldDefinition<BooleanFieldModel>;
        readonly violationCourtAppearanceRequiredNo: FieldDefinition<BooleanFieldModel>;
        readonly violationDateOfViolation: FieldDefinition<StringFieldModel>;
        readonly violationTimeOfViolation: FieldDefinition<StringFieldModel>;
        readonly violationScPoints: FieldDefinition<NumberFieldModel>;
        readonly violationBloodAlcoholLevel: FieldDefinition<StringFieldModel>;
        readonly violationSpeed: FieldDefinition<NumberFieldModel>;
        readonly violationSpeedLimit: FieldDefinition<NumberFieldModel>;
    };

    readonly violationLocationSection: SectionDefinition<ViolationLocationSectionModel>;
    readonly violationLocationFields: {
        readonly violationLocation: FieldDefinition<StringFieldModel>;
        readonly violationLocationCounty: FieldDefinition<OptionFieldModel>;
        readonly violationLocationLatitude: FieldDefinition<StringFieldModel>;
        readonly violationLocationLongitude: FieldDefinition<StringFieldModel>;
        readonly violationLocationCity: FieldDefinition<StringFieldModel>;
    };

    readonly arrestingOfficerSection: SectionDefinition<ArrestingOfficerSectionModel>;
    readonly arrestingOfficerFields: {
        readonly arrestingOfficerName: FieldDefinition<StringFieldModel>;
        readonly arrestingOfficerRank: FieldDefinition<StringFieldModel>;
        readonly arrestingOfficerSccjaOfficerNumber: FieldDefinition<StringFieldModel>;
        readonly arrestingOfficerBailDeposited: FieldDefinition<StringFieldModel>;
        readonly arrestingOfficerDateOfArrest: FieldDefinition<StringFieldModel>;
        readonly arrestingOfficerBondAmountRequested: FieldDefinition<StringFieldModel>;
    };

    readonly footerSection: SectionDefinition<FooterSectionModel>;
    readonly footerFields: {
        readonly footerTicketNumber: FieldDefinition<StringFieldModel>;
    };

    readonly trialPage: PageDefinition<TrialPageModel>;

    readonly trialHeaderSection: SectionDefinition<TrialHeaderSectionModel>;
    readonly trialHeaderFields: {
        readonly trialHeaderNotes: FieldDefinition<StringFieldModel>;
        readonly trialHeaderVoid: FieldDefinition<BooleanFieldModel>;
    };

    readonly trialViolatorSection: SectionDefinition<TrialViolatorSectionModel>;
    readonly trialViolatorFields: {
        readonly trialViolatorFirstName: FieldDefinition<StringFieldModel>;
        readonly trialViolatorMiddleName: FieldDefinition<StringFieldModel>;
        readonly trialViolatorLastName: FieldDefinition<StringFieldModel>;
        readonly trialViolatorStreetAddress: FieldDefinition<StringFieldModel>;
        readonly trialViolatorCity: FieldDefinition<StringFieldModel>;
        readonly trialViolatorState: FieldDefinition<OptionFieldModel>;
        readonly trialViolatorZipCode: FieldDefinition<StringFieldModel>;
        readonly trialViolatorDriverLicenseState: FieldDefinition<OptionFieldModel>;
        readonly trialViolatorDriverLicenseNumber: FieldDefinition<StringFieldModel>;
        readonly trialViolatorDriverLicenseClass: FieldDefinition<OptionFieldModel>;
        readonly trialViolatorCommercialDriverLicenseYes: FieldDefinition<BooleanFieldModel>;
        readonly trialViolatorCommercialDriverLicenseNo: FieldDefinition<BooleanFieldModel>;
        readonly trialViolatorRace: FieldDefinition<OptionFieldModel>;
        readonly trialViolatorSex: FieldDefinition<OptionFieldModel>;
        readonly trialViolatorDateOfBirth: FieldDefinition<StringFieldModel>;
        readonly trialViolatorHeight: FieldDefinition<StringFieldModel>;
        readonly trialViolatorWeight: FieldDefinition<NumberFieldModel>;
        readonly trialViolatorHairColor: FieldDefinition<OptionFieldModel>;
        readonly trialViolatorEyeColor: FieldDefinition<OptionFieldModel>;
    };

    readonly trialVehicleSection: SectionDefinition<TrialVehicleSectionModel>;
    readonly trialVehicleFields: {
        readonly trialVehicleLicenseNumber: FieldDefinition<StringFieldModel>;
        readonly trialVehicleLicenseState: FieldDefinition<OptionFieldModel>;
        readonly trialVehicleMake: FieldDefinition<OptionFieldModel>;
        readonly trialVehicleYear: FieldDefinition<NumberFieldModel>;
        readonly trialVehicleAuto: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleBicycle: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleCombination: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleCommercialVehicle: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleHazardousMaterials: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleMoped: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleMotorcycle: FieldDefinition<BooleanFieldModel>;
        readonly trialVehiclePedestrian: FieldDefinition<BooleanFieldModel>;
        readonly trialVehicleOther: FieldDefinition<BooleanFieldModel>;
    };

    readonly trialOwnerSection: SectionDefinition<TrialOwnerSectionModel>;
    readonly trialOwnerFields: {
        readonly trialOwnerFirstName: FieldDefinition<StringFieldModel>;
        readonly trialOwnerMiddleName: FieldDefinition<StringFieldModel>;
        readonly trialOwnerLastName: FieldDefinition<StringFieldModel>;
        readonly trialOwnerStreetAddress: FieldDefinition<StringFieldModel>;
        readonly trialOwnerCity: FieldDefinition<StringFieldModel>;
        readonly trialOwnerState: FieldDefinition<OptionFieldModel>;
        readonly trialOwnerZipCode: FieldDefinition<StringFieldModel>;
    };

    readonly trialCourtSection: SectionDefinition<TrialCourtSectionModel>;
    readonly trialCourtFields: {
        readonly trialCourtName: FieldDefinition<StringFieldModel>;
        readonly trialCourtStreetAddress: FieldDefinition<StringFieldModel>;
        readonly trialCourtDateOfTrial: FieldDefinition<StringFieldModel>;
        readonly trialCourtTimeOfTrial: FieldDefinition<StringFieldModel>;
        readonly trialCourtCity: FieldDefinition<StringFieldModel>;
        readonly trialCourtState: FieldDefinition<OptionFieldModel>;
        readonly trialCourtZipCode: FieldDefinition<StringFieldModel>;
    };

    readonly trialViolationSection: SectionDefinition<TrialViolationSectionModel>;
    readonly trialViolationFields: {
        readonly trialViolationSectionNumber: FieldDefinition<StringFieldModel>;
        readonly trialViolationDescription: FieldDefinition<StringFieldModel>;
        readonly trialViolationCourtAppearanceRequiredYes: FieldDefinition<BooleanFieldModel>;
        readonly trialViolationCourtAppearanceRequiredNo: FieldDefinition<BooleanFieldModel>;
        readonly trialViolationDateOfViolation: FieldDefinition<StringFieldModel>;
        readonly trialViolationTimeOfViolation: FieldDefinition<StringFieldModel>;
        readonly trialViolationScPoints: FieldDefinition<NumberFieldModel>;
        readonly trialViolationBloodAlcoholLevel: FieldDefinition<StringFieldModel>;
        readonly trialViolationSpeed: FieldDefinition<NumberFieldModel>;
        readonly trialViolationSpeedLimit: FieldDefinition<NumberFieldModel>;
    };

    readonly trialViolationLocationSection: SectionDefinition<TrialViolationLocationSectionModel>;
    readonly trialViolationLocationFields: {
        readonly trialViolationLocation: FieldDefinition<StringFieldModel>;
        readonly trialViolationLocationCounty: FieldDefinition<OptionFieldModel>;
        readonly trialViolationLocationLatitude: FieldDefinition<StringFieldModel>;
        readonly trialViolationLocationLongitude: FieldDefinition<StringFieldModel>;
        readonly trialViolationLocationCity: FieldDefinition<StringFieldModel>;
    };

    readonly trialArrestingOfficerSection: SectionDefinition<TrialArrestingOfficerSectionModel>;
    readonly trialArrestingOfficerFields: {
        readonly trialArrestingOfficerName: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerRank: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerSccjaOfficerNumber: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerBailDeposited: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerDateOfArrest: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerBondAmountRequested: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerDateBailReceived: FieldDefinition<StringFieldModel>;
        readonly trialArrestingOfficerBailReceivedBy: FieldDefinition<StringFieldModel>;
    };

    readonly trialCourtInformationSection: SectionDefinition<TrialCourtInformationSectionModel>;
    readonly trialCourtInformationFields: {
        readonly trialCourtInformationCaseBeforeMagistrate: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationCaseBeforeMunicipalCourt: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationCaseBeforeCircuitCourt: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationCaseBeforeFamilyCourt: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationCaseBeforeFederalCourt: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationCourtIfDifferent: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationTrialByJudge: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationTrialByJury: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationDefendantDidNotAppear: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationDefendantAppeared: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationDispositionDate: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationNolleProssed: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationGuilty: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationForfeitedBond: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationNotGuilty: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationPledNoloContendere: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationDeterminedBac: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationChargeConvictedOf: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationSameAsOriginal: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationScPoints: FieldDefinition<NumberFieldModel>;
        readonly trialCourtInformationJail: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationSuspend: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationFine: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationAmountCollected: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationAmountSuspended: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationCommittedTo: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationVehicleSearched: FieldDefinition<BooleanFieldModel>;
        readonly trialCourtInformationCertifiedCorrect: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationCertifiedDate: FieldDefinition<StringFieldModel>;
        readonly trialCourtInformationArrestResultOfCollision: FieldDefinition<BooleanFieldModel>;
    };

    readonly trialFooterSection: SectionDefinition<TrialFooterSectionModel>;
    readonly trialFooterFields: {
        readonly trialFooterTicketNumber: FieldDefinition<StringFieldModel>;
    };

    readonly noticePage: PageDefinition<NoticePageModel>;

    readonly ruleCollection: RuleCollection;
}

/** Represents the schema definition for the S438 form, defining its pages, sections, and fields. */
export class S438FormSchema extends Schema implements IS438FormSchema {
    readonly formDefinition: FormDefinition<S438FormModel> = DefinitionFactory.form<S438FormModel>("s438-form", S438FormModel, this);

    readonly frontPage: PageDefinition<FrontPageModel> = DefinitionFactory.page<FrontPageModel>("front-page", this.formDefinition, FrontPageModel, { isRepeating: true, title: "Violation" });

    readonly headerSection: SectionDefinition<HeaderSectionModel> = DefinitionFactory.section<HeaderSectionModel>("header-section", this.frontPage, HeaderSectionModel, { isShared: true });

    readonly violatorSection: SectionDefinition<ViolatorSectionModel> = DefinitionFactory.section<ViolatorSectionModel>("violator-section", this.frontPage, ViolatorSectionModel, { dictationName: "violator", isShared: true, title: "Violator" });
    readonly violatorFields = defineFields(this.violatorSection, {
        violatorFirstName: { label: "First Name", ctor: StringFieldModel },
        violatorMiddleName: { label: "Middle Name", ctor: StringFieldModel },
        violatorLastName: { label: "Last Name", ctor: StringFieldModel },
        violatorStreetAddress: { label: "Street Address", ctor: StringFieldModel },
        violatorCity: { label: "City", ctor: StringFieldModel },
        violatorState: { label: "State", ctor: OptionFieldModel },
        violatorZipCode: { label: "Zip Code", ctor: StringFieldModel },
        violatorDriverLicenseState: { label: "DL State", ctor: OptionFieldModel, dictationNames: ["driver license state"] },
        violatorDriverLicenseNumber: { label: "Driver License No.", ctor: StringFieldModel, dictationNames: ["driver license", "driver license number"] },
        violatorDriverLicenseClass: { label: "Class", ctor: OptionFieldModel, dictationNames: ["license class"] },
        violatorCommercialDriverLicenseYes: { label: "Yes", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["cdl yes"] },
        violatorCommercialDriverLicenseNo: { label: "No", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["cdl no"] },
        violatorRace: { label: "Race", ctor: OptionFieldModel },
        violatorSex: { label: "Sex", ctor: OptionFieldModel },
        violatorDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel },
        violatorHeight: { label: "Height", ctor: StringFieldModel },
        violatorWeight: { label: "Weight", ctor: NumberFieldModel },
        violatorHairColor: { label: "Hair Color", ctor: OptionFieldModel },
        violatorEyeColor: { label: "Eye Color", ctor: OptionFieldModel }
    });

    readonly vehicleSection: SectionDefinition<VehicleSectionModel> = DefinitionFactory.section<VehicleSectionModel>("vehicle-section", this.frontPage, VehicleSectionModel, { isShared: true, title: "Vehicle" });
    readonly vehicleFields = defineFields(this.vehicleSection, {
        vehicleLicenseNumber: { label: "License Number", ctor: StringFieldModel, dictationNames: ["plate", "tag"] },
        vehicleLicenseState: { label: "License State", ctor: OptionFieldModel, dictationNames: ["plate state"] },
        vehicleMake: { label: "Make", ctor: OptionFieldModel },
        vehicleYear: { label: "Year", ctor: NumberFieldModel },
        vehicleAuto: { label: "Auto", ctor: BooleanFieldModel },
        vehicleBicycle: { label: "Bicycle", ctor: BooleanFieldModel },
        vehicleCombination: { label: "Combination", ctor: BooleanFieldModel },
        vehicleCommercialVehicle: { label: "Commercial Vehicle", ctor: BooleanFieldModel },
        vehicleHazardousMaterials: { label: "Hazardous Materials", ctor: BooleanFieldModel },
        vehicleMoped: { label: "Moped", ctor: BooleanFieldModel },
        vehicleMotorcycle: { label: "Motorcycle", ctor: BooleanFieldModel },
        vehiclePedestrian: { label: "Pedestrian", ctor: BooleanFieldModel },
        vehicleOther: { label: "Other", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["other vehicle"] }
    });

    readonly ownerSection: SectionDefinition<OwnerSectionModel> = DefinitionFactory.section<OwnerSectionModel>("owner-section", this.frontPage, OwnerSectionModel, { dictationName: "owner", isShared: true, title: "Owner" });
    readonly ownerFields = defineFields(this.ownerSection, {
        ownerFirstName: { label: "First Name", ctor: StringFieldModel },
        ownerMiddleName: { label: "Middle Name", ctor: StringFieldModel },
        ownerLastName: { label: "Last Name", ctor: StringFieldModel },
        ownerStreetAddress: { label: "Street Address", ctor: StringFieldModel },
        ownerCity: { label: "City", ctor: StringFieldModel },
        ownerState: { label: "State", ctor: OptionFieldModel },
        ownerZipCode: { label: "Zip Code", ctor: StringFieldModel }
    });

    readonly courtSection: SectionDefinition<CourtSectionModel> = DefinitionFactory.section<CourtSectionModel>("court-section", this.frontPage, CourtSectionModel, { dictationName: "court", isShared: true, title: "Court" });
    readonly courtFields = defineFields(this.courtSection, {
        courtName: { label: "Name of Trial Court", ctor: StringFieldModel, dictationNames: ["court name"] },
        courtStreetAddress: { label: "Street Address", ctor: StringFieldModel },
        courtDateOfTrial: { label: "Date of Trial", ctor: StringFieldModel, dictationNames: ["trial date"] },
        courtTimeOfTrial: { label: "Time of Trial", ctor: StringFieldModel, dictationNames: ["trial time"] },
        courtCity: { label: "City", ctor: StringFieldModel },
        courtState: { label: "State", ctor: OptionFieldModel },
        courtZipCode: { label: "Zip Code", ctor: StringFieldModel }
    });

    readonly violationSection: SectionDefinition<ViolationSectionModel> = DefinitionFactory.section<ViolationSectionModel>("violation-section", this.frontPage, ViolationSectionModel, { title: "Violation" });
    readonly violationFields = defineFields(this.violationSection, {
        violationSectionNumber: { label: "Violation Section No.", ctor: StringFieldModel, dictationNames: ["section number", "statute"] },
        violationDescription: { label: "Violation - Court Appearance Required", ctor: StringFieldModel, dictationNames: ["violation", "description", "charge"] },
        violationCourtAppearanceRequiredYes: { label: "Court Appearance Required (Yes)", ctor: BooleanFieldModel, dictationNames: ["court appearance yes"] },
        violationCourtAppearanceRequiredNo: { label: "Court Appearance Required (No)", ctor: BooleanFieldModel, dictationNames: ["court appearance no"] },
        violationDateOfViolation: { label: "Date of Violation", ctor: StringFieldModel, dictationNames: ["date"] },
        violationTimeOfViolation: { label: "Time of Viol.", ctor: StringFieldModel, dictationNames: ["time", "time of violation"] },
        violationScPoints: { label: "SC Points", ctor: NumberFieldModel },
        violationBloodAlcoholLevel: { label: "Blood Alcohol Level", ctor: StringFieldModel, dictationNames: ["blood alcohol"] },
        violationSpeed: { label: "Speed", ctor: NumberFieldModel },
        violationSpeedLimit: { label: "Limit", ctor: NumberFieldModel, dictationNames: ["speed limit"] }
    });

    readonly violationLocationSection: SectionDefinition<ViolationLocationSectionModel> = DefinitionFactory.section<ViolationLocationSectionModel>("violation-location-section", this.frontPage, ViolationLocationSectionModel, { dictationName: "location", isShared: true, title: "Violation Location" });
    readonly violationLocationFields = defineFields(this.violationLocationSection, {
        violationLocation: { label: "Violation Location", ctor: StringFieldModel, dictationNames: ["location"] },
        violationLocationCounty: { label: "County", ctor: OptionFieldModel, name: "violation-county" },
        violationLocationLatitude: { label: "Latitude", ctor: StringFieldModel, name: "violation-latitude" },
        violationLocationLongitude: { label: "Longitude", ctor: StringFieldModel, name: "violation-longitude" },
        violationLocationCity: { label: "City", ctor: StringFieldModel, name: "violation-city" }
    });

    readonly arrestingOfficerSection: SectionDefinition<ArrestingOfficerSectionModel> = DefinitionFactory.section<ArrestingOfficerSectionModel>("arresting-officer-section", this.frontPage, ArrestingOfficerSectionModel, { isShared: true, title: "Arresting Officer" });
    readonly arrestingOfficerFields = defineFields(this.arrestingOfficerSection, {
        arrestingOfficerName: { label: "Name and Rank of Arresting Officer", ctor: StringFieldModel, dictationNames: ["officer", "officer name"] },
        arrestingOfficerRank: { label: "Rank", ctor: StringFieldModel },
        arrestingOfficerSccjaOfficerNumber: { label: "SCCJA Officer Number", ctor: StringFieldModel, dictationNames: ["cja", "officer number"] },
        arrestingOfficerBailDeposited: { label: "Bail Deposited", ctor: StringFieldModel },
        arrestingOfficerDateOfArrest: { label: "Date of Arrest", ctor: StringFieldModel },
        arrestingOfficerBondAmountRequested: { label: "Bond Amount Requested", ctor: StringFieldModel, dictationNames: ["bond"] }
    });

    // each violation is a ticket of its own, under a number the host deals
    readonly footerSection: SectionDefinition<FooterSectionModel> = DefinitionFactory.section<FooterSectionModel>("footer-section", this.frontPage, FooterSectionModel, { title: "Ticket Number" });
    readonly footerFields = defineFields(this.footerSection, {
        footerTicketNumber: { label: "Ticket Number", ctor: StringFieldModel, numberedBy: "host" }
    });

    // the trial copy, written in place of the front pages: one page per charge, plus the disposition
    readonly trialPage: PageDefinition<TrialPageModel> = DefinitionFactory.page<TrialPageModel>("trial-page", this.formDefinition, TrialPageModel, { isRepeating: true, title: "Violation" });

    readonly trialHeaderSection: SectionDefinition<TrialHeaderSectionModel> = DefinitionFactory.section<TrialHeaderSectionModel>("trial-header-section", this.trialPage, TrialHeaderSectionModel, { isShared: true, title: "Notes" });
    readonly trialHeaderFields = defineFields(this.trialHeaderSection, {
        // free text, kept as written
        trialHeaderNotes: { label: "Notes", ctor: StringFieldModel, textCase: "none" },
        trialHeaderVoid: { label: "Void", ctor: BooleanFieldModel }
    });

    readonly trialViolatorSection: SectionDefinition<TrialViolatorSectionModel> = DefinitionFactory.section<TrialViolatorSectionModel>("trial-violator-section", this.trialPage, TrialViolatorSectionModel, { dictationName: "violator", isShared: true, title: "Violator" });
    readonly trialViolatorFields = defineFields(this.trialViolatorSection, {
        trialViolatorFirstName: { label: "First Name", ctor: StringFieldModel },
        trialViolatorMiddleName: { label: "Middle Name", ctor: StringFieldModel },
        trialViolatorLastName: { label: "Last Name", ctor: StringFieldModel },
        trialViolatorStreetAddress: { label: "Street Address", ctor: StringFieldModel },
        trialViolatorCity: { label: "City", ctor: StringFieldModel },
        trialViolatorState: { label: "State", ctor: OptionFieldModel },
        trialViolatorZipCode: { label: "Zip Code", ctor: StringFieldModel },
        trialViolatorDriverLicenseState: { label: "DL State", ctor: OptionFieldModel, dictationNames: ["driver license state"] },
        trialViolatorDriverLicenseNumber: { label: "Driver License No.", ctor: StringFieldModel, dictationNames: ["driver license", "driver license number"] },
        trialViolatorDriverLicenseClass: { label: "Class", ctor: OptionFieldModel, dictationNames: ["license class"] },
        trialViolatorCommercialDriverLicenseYes: { label: "Yes", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["cdl yes"] },
        trialViolatorCommercialDriverLicenseNo: { label: "No", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["cdl no"] },
        trialViolatorRace: { label: "Race", ctor: OptionFieldModel },
        trialViolatorSex: { label: "Sex", ctor: OptionFieldModel },
        trialViolatorDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel },
        trialViolatorHeight: { label: "Height", ctor: StringFieldModel },
        trialViolatorWeight: { label: "Weight", ctor: NumberFieldModel },
        trialViolatorHairColor: { label: "Hair Color", ctor: OptionFieldModel },
        trialViolatorEyeColor: { label: "Eye Color", ctor: OptionFieldModel }
    });

    readonly trialVehicleSection: SectionDefinition<TrialVehicleSectionModel> = DefinitionFactory.section<TrialVehicleSectionModel>("trial-vehicle-section", this.trialPage, TrialVehicleSectionModel, { isShared: true, title: "Vehicle" });
    readonly trialVehicleFields = defineFields(this.trialVehicleSection, {
        trialVehicleLicenseNumber: { label: "License Number", ctor: StringFieldModel, dictationNames: ["plate", "tag"] },
        trialVehicleLicenseState: { label: "License State", ctor: OptionFieldModel, dictationNames: ["plate state"] },
        trialVehicleMake: { label: "Make", ctor: OptionFieldModel },
        trialVehicleYear: { label: "Year", ctor: NumberFieldModel },
        trialVehicleAuto: { label: "Auto", ctor: BooleanFieldModel },
        trialVehicleBicycle: { label: "Bicycle", ctor: BooleanFieldModel },
        trialVehicleCombination: { label: "Comb.", ctor: BooleanFieldModel, dictationNames: ["combination"] },
        trialVehicleCommercialVehicle: { label: "Comm. Veh.", ctor: BooleanFieldModel, dictationNames: ["commercial vehicle"] },
        trialVehicleHazardousMaterials: { label: "Haz. Mt.", ctor: BooleanFieldModel, dictationNames: ["hazardous materials"] },
        trialVehicleMoped: { label: "Moped", ctor: BooleanFieldModel },
        trialVehicleMotorcycle: { label: "Mtrcycl.", ctor: BooleanFieldModel, dictationNames: ["motorcycle"] },
        trialVehiclePedestrian: { label: "Pedestrian", ctor: BooleanFieldModel },
        trialVehicleOther: { label: "Other", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["other vehicle"] }
    });

    readonly trialOwnerSection: SectionDefinition<TrialOwnerSectionModel> = DefinitionFactory.section<TrialOwnerSectionModel>("trial-owner-section", this.trialPage, TrialOwnerSectionModel, { dictationName: "owner", isShared: true, title: "Owner" });
    readonly trialOwnerFields = defineFields(this.trialOwnerSection, {
        trialOwnerFirstName: { label: "First Name", ctor: StringFieldModel },
        trialOwnerMiddleName: { label: "Middle Name", ctor: StringFieldModel },
        trialOwnerLastName: { label: "Last Name", ctor: StringFieldModel },
        trialOwnerStreetAddress: { label: "Street Address", ctor: StringFieldModel },
        trialOwnerCity: { label: "City", ctor: StringFieldModel },
        trialOwnerState: { label: "State", ctor: OptionFieldModel },
        trialOwnerZipCode: { label: "Zip Code", ctor: StringFieldModel }
    });

    readonly trialCourtSection: SectionDefinition<TrialCourtSectionModel> = DefinitionFactory.section<TrialCourtSectionModel>("trial-court-section", this.trialPage, TrialCourtSectionModel, { dictationName: "court", isShared: true, title: "Court" });
    readonly trialCourtFields = defineFields(this.trialCourtSection, {
        trialCourtName: { label: "Name of Trial Court", ctor: StringFieldModel, dictationNames: ["court name"] },
        trialCourtStreetAddress: { label: "Street Address", ctor: StringFieldModel },
        trialCourtDateOfTrial: { label: "Date of Trial", ctor: StringFieldModel, dictationNames: ["trial date"] },
        trialCourtTimeOfTrial: { label: "Time of Trial", ctor: StringFieldModel, dictationNames: ["trial time"] },
        trialCourtCity: { label: "City", ctor: StringFieldModel },
        trialCourtState: { label: "State", ctor: OptionFieldModel },
        trialCourtZipCode: { label: "Zip Code", ctor: StringFieldModel }
    });

    readonly trialViolationSection: SectionDefinition<TrialViolationSectionModel> = DefinitionFactory.section<TrialViolationSectionModel>("trial-violation-section", this.trialPage, TrialViolationSectionModel, { title: "Violation" });
    readonly trialViolationFields = defineFields(this.trialViolationSection, {
        trialViolationSectionNumber: { label: "Violation Section No.", ctor: StringFieldModel, dictationNames: ["section number", "statute"] },
        trialViolationDescription: { label: "Violation - Court Appearance Required", ctor: StringFieldModel, dictationNames: ["violation", "description", "charge"] },
        trialViolationCourtAppearanceRequiredYes: { label: "Yes", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["court appearance yes"] },
        trialViolationCourtAppearanceRequiredNo: { label: "No", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["court appearance no"] },
        trialViolationDateOfViolation: { label: "Date of Violation", ctor: StringFieldModel, dictationNames: ["date"] },
        trialViolationTimeOfViolation: { label: "Time of Viol.", ctor: StringFieldModel, dictationNames: ["time", "time of violation"] },
        trialViolationScPoints: { label: "SC Points", ctor: NumberFieldModel },
        trialViolationBloodAlcoholLevel: { label: "Blood Alcohol Level", ctor: StringFieldModel, dictationNames: ["blood alcohol"] },
        trialViolationSpeed: { label: "Speed", ctor: NumberFieldModel },
        trialViolationSpeedLimit: { label: "Limit", ctor: NumberFieldModel, dictationNames: ["speed limit"] }
    });

    readonly trialViolationLocationSection: SectionDefinition<TrialViolationLocationSectionModel> = DefinitionFactory.section<TrialViolationLocationSectionModel>("trial-violation-location-section", this.trialPage, TrialViolationLocationSectionModel, { dictationName: "location", isShared: true, title: "Violation Location" });
    readonly trialViolationLocationFields = defineFields(this.trialViolationLocationSection, {
        trialViolationLocation: { label: "Violation Location", ctor: StringFieldModel, dictationNames: ["location"] },
        trialViolationLocationCounty: { label: "County", ctor: OptionFieldModel },
        trialViolationLocationLatitude: { label: "Latitude", ctor: StringFieldModel },
        trialViolationLocationLongitude: { label: "Longitude", ctor: StringFieldModel },
        trialViolationLocationCity: { label: "City", ctor: StringFieldModel }
    });

    readonly trialArrestingOfficerSection: SectionDefinition<TrialArrestingOfficerSectionModel> = DefinitionFactory.section<TrialArrestingOfficerSectionModel>("trial-arresting-officer-section", this.trialPage, TrialArrestingOfficerSectionModel, { isShared: true, title: "Arresting Officer" });
    readonly trialArrestingOfficerFields = defineFields(this.trialArrestingOfficerSection, {
        trialArrestingOfficerName: { label: "Name and Rank of Arresting Officer", ctor: StringFieldModel, dictationNames: ["officer", "officer name"] },
        trialArrestingOfficerRank: { label: "Rank", ctor: StringFieldModel },
        trialArrestingOfficerSccjaOfficerNumber: { label: "SCCJA Officer Number", ctor: StringFieldModel, dictationNames: ["cja", "officer number"] },
        trialArrestingOfficerBailDeposited: { label: "Bail Deposited", ctor: StringFieldModel },
        trialArrestingOfficerDateOfArrest: { label: "Date of Arrest", ctor: StringFieldModel },
        trialArrestingOfficerBondAmountRequested: { label: "Bond Amount Requested", ctor: StringFieldModel, dictationNames: ["bond"] },
        trialArrestingOfficerDateBailReceived: { label: "Date Bail Rec'd", ctor: StringFieldModel, dictationNames: ["date bail received"] },
        trialArrestingOfficerBailReceivedBy: { label: "By", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["received by"] }
    });

    readonly trialCourtInformationSection: SectionDefinition<TrialCourtInformationSectionModel> = DefinitionFactory.section<TrialCourtInformationSectionModel>("trial-court-information-section", this.trialPage, TrialCourtInformationSectionModel, { dictationName: "disposition", isShared: true, title: "Court Information" });
    readonly trialCourtInformationFields = defineFields(this.trialCourtInformationSection, {
        trialCourtInformationCaseBeforeMagistrate: { label: "Magistrate", ctor: BooleanFieldModel },
        trialCourtInformationCaseBeforeMunicipalCourt: { label: "Mun. Court", ctor: BooleanFieldModel, dictationNames: ["municipal court"] },
        trialCourtInformationCaseBeforeCircuitCourt: { label: "Circuit Court", ctor: BooleanFieldModel },
        trialCourtInformationCaseBeforeFamilyCourt: { label: "Family Court", ctor: BooleanFieldModel },
        trialCourtInformationCaseBeforeFederalCourt: { label: "Federal Court", ctor: BooleanFieldModel },
        trialCourtInformationCourtIfDifferent: { label: "Name of the Trial Court if Different from Above", ctor: StringFieldModel, dictationNames: ["different court"] },
        trialCourtInformationTrialByJudge: { label: "Trial Judge", ctor: BooleanFieldModel },
        trialCourtInformationTrialByJury: { label: "Jury", ctor: BooleanFieldModel },
        trialCourtInformationDefendantDidNotAppear: { label: "Did Not Appear", ctor: BooleanFieldModel },
        trialCourtInformationDefendantAppeared: { label: "Appeared", ctor: BooleanFieldModel },
        trialCourtInformationDispositionDate: { label: "Disposition Date", ctor: StringFieldModel },
        trialCourtInformationNolleProssed: { label: "Nolle Prossed", ctor: BooleanFieldModel },
        trialCourtInformationGuilty: { label: "Guilty", ctor: BooleanFieldModel },
        trialCourtInformationForfeitedBond: { label: "Forfeited Bond", ctor: BooleanFieldModel },
        trialCourtInformationNotGuilty: { label: "Not Guilty", ctor: BooleanFieldModel },
        trialCourtInformationPledNoloContendere: { label: "Pled Nolo Contendere", ctor: BooleanFieldModel },
        trialCourtInformationDeterminedBac: { label: "Determined BAC", ctor: BooleanFieldModel, dictationNames: ["bac", "determined bac"] },
        trialCourtInformationChargeConvictedOf: { label: "Charge Convicted Of", ctor: StringFieldModel },
        trialCourtInformationSameAsOriginal: { label: "Same as Original", ctor: BooleanFieldModel },
        trialCourtInformationScPoints: { label: "SC Points", ctor: NumberFieldModel },
        trialCourtInformationJail: { label: "Jail", ctor: StringFieldModel },
        trialCourtInformationSuspend: { label: "Suspend", ctor: StringFieldModel },
        trialCourtInformationFine: { label: "Fine", ctor: StringFieldModel },
        trialCourtInformationAmountCollected: { label: "Amt. Collected", ctor: StringFieldModel, dictationNames: ["amount collected"] },
        trialCourtInformationAmountSuspended: { label: "Amt. Suspended", ctor: StringFieldModel, dictationNames: ["amount suspended"] },
        trialCourtInformationCommittedTo: { label: "Committed To", ctor: StringFieldModel },
        trialCourtInformationVehicleSearched: { label: "Vehicle Searched", ctor: BooleanFieldModel },
        trialCourtInformationCertifiedCorrect: { label: "Certified Correct", ctor: StringFieldModel },
        trialCourtInformationCertifiedDate: { label: "Date", ctor: StringFieldModel, dictationLabel: false, dictationNames: ["certified date"] },
        trialCourtInformationArrestResultOfCollision: { label: "Arrest as Result of Collision", ctor: BooleanFieldModel }
    });

    readonly trialFooterSection: SectionDefinition<TrialFooterSectionModel> = DefinitionFactory.section<TrialFooterSectionModel>("trial-footer-section", this.trialPage, TrialFooterSectionModel, { title: "Ticket Number" });
    readonly trialFooterFields = defineFields(this.trialFooterSection, {
        trialFooterTicketNumber: { label: "Ticket #", ctor: StringFieldModel, numberedBy: "host" }
    });

    // declared after the front and trial pages, so whichever of them the citation is on comes before it
    readonly noticePage: PageDefinition<NoticePageModel> = DefinitionFactory.page<NoticePageModel>("notice-page", this.formDefinition, NoticePageModel, { title: "Notice" });

    readonly ruleCollection: RuleCollection = createRuleCollection(this);
}
