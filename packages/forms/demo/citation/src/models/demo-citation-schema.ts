import {
    defineFields,
    ISchema,
    BehaviorCollection,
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

import { DemoCitationFormModel } from "./demo-citation-form";
import { createBehaviorCollection } from "./demo-citation-behaviors";
import { createRuleCollection } from "./demo-citation-rules";

import { ChargeSectionModel } from "./citation-page/charge-section";
import { CitationPageModel } from "./citation-page/citation-page";
import { OfficerSectionModel } from "./citation-page/officer-section";
import { VehicleSectionModel } from "./citation-page/vehicle-section";
import { ViolatorSectionModel } from "./citation-page/violator-section";
import { CourtSectionModel } from "./notice-page/court-section";
import { NoticePageModel } from "./notice-page/notice-page";

export interface IDemoCitationFormSchema extends ISchema {
    readonly citationPage: PageDefinition<CitationPageModel>;

    readonly violatorSection: SectionDefinition<ViolatorSectionModel>;
    readonly violatorFields: {
        readonly violatorFirstName: FieldDefinition<StringFieldModel>;
        readonly violatorLastName: FieldDefinition<StringFieldModel>;
        readonly violatorDateOfBirth: FieldDefinition<StringFieldModel>;
        readonly violatorSex: FieldDefinition<OptionFieldModel>;
        readonly violatorAddress: FieldDefinition<StringFieldModel>;
        readonly violatorCity: FieldDefinition<StringFieldModel>;
        readonly violatorState: FieldDefinition<OptionFieldModel>;
        readonly violatorZipCode: FieldDefinition<StringFieldModel>;
    };

    readonly vehicleSection: SectionDefinition<VehicleSectionModel>;
    readonly vehicleFields: {
        readonly vehicleYear: FieldDefinition<NumberFieldModel>;
        readonly vehicleMake: FieldDefinition<OptionFieldModel>;
        readonly vehicleModel: FieldDefinition<OptionFieldModel>;
        readonly vehiclePlate: FieldDefinition<StringFieldModel>;
        readonly vehiclePlateState: FieldDefinition<OptionFieldModel>;
    };

    readonly chargeSection: SectionDefinition<ChargeSectionModel>;
    readonly chargeFields: {
        readonly chargeCitationNumber: FieldDefinition<StringFieldModel>;
        readonly chargeViolationDate: FieldDefinition<StringFieldModel>;
        readonly chargeViolationTime: FieldDefinition<StringFieldModel>;
        readonly chargeLocation: FieldDefinition<StringFieldModel>;
        readonly chargeStatute: FieldDefinition<StringFieldModel>;
        readonly chargeDescription: FieldDefinition<StringFieldModel>;
        readonly chargeFine: FieldDefinition<NumberFieldModel>;
    };

    readonly officerSection: SectionDefinition<OfficerSectionModel>;
    readonly officerFields: {
        readonly officerName: FieldDefinition<StringFieldModel>;
        readonly officerBadgeNumber: FieldDefinition<StringFieldModel>;
    };

    readonly noticePage: PageDefinition<NoticePageModel>;

    readonly courtSection: SectionDefinition<CourtSectionModel>;
    readonly courtFields: {
        readonly courtName: FieldDefinition<StringFieldModel>;
        readonly courtDate: FieldDefinition<StringFieldModel>;
        readonly courtTime: FieldDefinition<StringFieldModel>;
    };

    /** What the boxes do as other answers change. */
    readonly behaviorCollection: BehaviorCollection;
    readonly ruleCollection: RuleCollection;
}

/** The demo citation's definition tree: a citation page repeating once per violation, whose violator, vehicle, officer and number are shared, and a notice page with the court. */
export class DemoCitationFormSchema extends Schema implements IDemoCitationFormSchema {
    readonly formDefinition: FormDefinition<DemoCitationFormModel> = DefinitionFactory.form<DemoCitationFormModel>("demo-citation-form", DemoCitationFormModel, this);

    readonly citationPage: PageDefinition<CitationPageModel> = DefinitionFactory.page<CitationPageModel>("citation-page", this.formDefinition, CitationPageModel, { isRepeating: true, title: "Violation" });

    readonly violatorSection: SectionDefinition<ViolatorSectionModel> = DefinitionFactory.section<ViolatorSectionModel>("violator-section", this.citationPage, ViolatorSectionModel, { isShared: true, title: "Violator" });
    readonly violatorFields = defineFields(this.violatorSection, {
        violatorFirstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        violatorLastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        violatorDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel, personal: "person" },
        violatorSex: { label: "Sex", ctor: OptionFieldModel },
        violatorAddress: { label: "Address", ctor: StringFieldModel, personal: "address" },
        violatorCity: { label: "City", ctor: StringFieldModel, personal: "address" },
        violatorState: { label: "State", ctor: OptionFieldModel, personal: "address" },
        violatorZipCode: { label: "Zip", ctor: StringFieldModel, personal: "address" }
    });

    readonly vehicleSection: SectionDefinition<VehicleSectionModel> = DefinitionFactory.section<VehicleSectionModel>("vehicle-section", this.citationPage, VehicleSectionModel, { isShared: true, title: "Vehicle" });
    readonly vehicleFields = defineFields(this.vehicleSection, {
        vehicleYear: { label: "Year", ctor: NumberFieldModel },
        vehicleMake: { label: "Make", ctor: OptionFieldModel },
        vehicleModel: { label: "Model", ctor: OptionFieldModel },
        vehiclePlate: { label: "Plate #", ctor: StringFieldModel, dictationNames: ["plate", "tag"], personal: "vehicle" },
        vehiclePlateState: { label: "Plate State", ctor: OptionFieldModel }
    });

    // the one section that differs page to page: each page is one violation, under a citation number of its own
    readonly chargeSection: SectionDefinition<ChargeSectionModel> = DefinitionFactory.section<ChargeSectionModel>("charge-section", this.citationPage, ChargeSectionModel, { title: "Violation" });
    readonly chargeFields = defineFields(this.chargeSection, {
        chargeCitationNumber: { label: "Citation #", ctor: StringFieldModel, dictationNames: ["citation"], numberedBy: "host" },
        chargeViolationDate: { label: "Date", ctor: StringFieldModel },
        chargeViolationTime: { label: "Time", ctor: StringFieldModel },
        chargeLocation: { label: "Location", ctor: StringFieldModel },
        chargeStatute: { label: "Statute", ctor: StringFieldModel },
        chargeDescription: { label: "Description", ctor: StringFieldModel },
        chargeFine: { label: "Fine", ctor: NumberFieldModel }
    });

    readonly officerSection: SectionDefinition<OfficerSectionModel> = DefinitionFactory.section<OfficerSectionModel>("officer-section", this.citationPage, OfficerSectionModel, { isShared: true, title: "Officer" });
    readonly officerFields = defineFields(this.officerSection, {
        officerName: { label: "Officer", ctor: StringFieldModel },
        officerBadgeNumber: { label: "Badge #", ctor: StringFieldModel, dictationNames: ["badge"] }
    });

    readonly noticePage: PageDefinition<NoticePageModel> = DefinitionFactory.page<NoticePageModel>("notice-page", this.formDefinition, NoticePageModel, { title: "Notice" });

    readonly courtSection: SectionDefinition<CourtSectionModel> = DefinitionFactory.section<CourtSectionModel>("court-section", this.noticePage, CourtSectionModel, { title: "Court" });
    readonly courtFields = defineFields(this.courtSection, {
        courtName: { label: "Court", ctor: StringFieldModel },
        courtDate: { label: "Court Date", ctor: StringFieldModel },
        courtTime: { label: "Court Time", ctor: StringFieldModel }
    });

    // declared last so that every field group above is initialized before the rules referencing them are built.
    readonly ruleCollection: RuleCollection = createRuleCollection(this);
    readonly behaviorCollection: BehaviorCollection = createBehaviorCollection(this);
}
