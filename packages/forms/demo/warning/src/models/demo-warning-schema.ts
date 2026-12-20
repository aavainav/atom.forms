import {
    defineFields,
    ISchema,
    BehaviorCollection,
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

import { DemoWarningFormModel } from "./demo-warning-form";
import { createBehaviorCollection } from "./demo-warning-behaviors";
import { createRuleCollection } from "./demo-warning-rules";

import { HeaderSectionModel } from "./warning-page/header-section";
import { OfficerSectionModel } from "./warning-page/officer-section";
import { PersonSectionModel } from "./warning-page/person-section";
import { ReasonSectionModel } from "./warning-page/reason-section";
import { StopSectionModel } from "./warning-page/stop-section";
import { VehicleSectionModel } from "./warning-page/vehicle-section";
import { WarningPageModel } from "./warning-page/warning-page";

export interface IDemoWarningFormSchema extends ISchema {
    readonly warningPage: PageDefinition<WarningPageModel>;

    readonly headerSection: SectionDefinition<HeaderSectionModel>;
    readonly headerFields: {
        readonly headerWarningNumber: FieldDefinition<StringFieldModel>;
    };

    readonly personSection: SectionDefinition<PersonSectionModel>;
    readonly personFields: {
        readonly personFirstName: FieldDefinition<StringFieldModel>;
        readonly personLastName: FieldDefinition<StringFieldModel>;
        readonly personDateOfBirth: FieldDefinition<StringFieldModel>;
        readonly personSex: FieldDefinition<OptionFieldModel>;
        readonly personAddress: FieldDefinition<StringFieldModel>;
        readonly personCity: FieldDefinition<StringFieldModel>;
        readonly personState: FieldDefinition<OptionFieldModel>;
        readonly personZipCode: FieldDefinition<StringFieldModel>;
    };

    readonly vehicleSection: SectionDefinition<VehicleSectionModel>;
    readonly vehicleFields: {
        readonly vehicleYear: FieldDefinition<NumberFieldModel>;
        readonly vehicleMake: FieldDefinition<OptionFieldModel>;
        readonly vehicleModel: FieldDefinition<OptionFieldModel>;
        readonly vehiclePlate: FieldDefinition<StringFieldModel>;
        readonly vehiclePlateState: FieldDefinition<OptionFieldModel>;
    };

    readonly stopSection: SectionDefinition<StopSectionModel>;
    readonly stopFields: {
        readonly stopDate: FieldDefinition<StringFieldModel>;
        readonly stopTime: FieldDefinition<StringFieldModel>;
        readonly stopLocation: FieldDefinition<StringFieldModel>;
    };

    readonly reasonSection: SectionDefinition<ReasonSectionModel>;
    readonly reasonFields: {
        readonly reasonSpeeding: FieldDefinition<BooleanFieldModel>;
        readonly reasonLaneUse: FieldDefinition<BooleanFieldModel>;
        readonly reasonEquipment: FieldDefinition<BooleanFieldModel>;
        readonly reasonSeatBelt: FieldDefinition<BooleanFieldModel>;
        readonly reasonOther: FieldDefinition<BooleanFieldModel>;
        readonly reasonOtherSpecify: FieldDefinition<StringFieldModel>;
    };

    readonly officerSection: SectionDefinition<OfficerSectionModel>;
    readonly officerFields: {
        readonly officerName: FieldDefinition<StringFieldModel>;
        readonly officerBadgeNumber: FieldDefinition<StringFieldModel>;
        readonly officerIssuedDate: FieldDefinition<StringFieldModel>;
        readonly officerIssuedTime: FieldDefinition<StringFieldModel>;
    };

    /** What the boxes do as other answers change. */
    readonly behaviorCollection: BehaviorCollection;
    readonly ruleCollection: RuleCollection;
}

/** The demo warning's definition tree: one page, with the number the host deals at the top. */
export class DemoWarningFormSchema extends Schema implements IDemoWarningFormSchema {
    readonly formDefinition: FormDefinition<DemoWarningFormModel> = DefinitionFactory.form<DemoWarningFormModel>("demo-warning-form", DemoWarningFormModel, this);

    readonly warningPage: PageDefinition<WarningPageModel> = DefinitionFactory.page<WarningPageModel>("warning-page", this.formDefinition, WarningPageModel, { title: "Warning" });

    readonly headerSection: SectionDefinition<HeaderSectionModel> = DefinitionFactory.section<HeaderSectionModel>("header-section", this.warningPage, HeaderSectionModel, { title: "Warning" });
    readonly headerFields = defineFields(this.headerSection, {
        headerWarningNumber: { label: "Warning #", ctor: StringFieldModel, dictationNames: ["warning"], numberedBy: "host" }
    });

    readonly personSection: SectionDefinition<PersonSectionModel> = DefinitionFactory.section<PersonSectionModel>("person-section", this.warningPage, PersonSectionModel, { title: "Person" });
    readonly personFields = defineFields(this.personSection, {
        personFirstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        personLastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        personDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel, personal: "person" },
        personSex: { label: "Sex", ctor: OptionFieldModel },
        personAddress: { label: "Address", ctor: StringFieldModel, personal: "address" },
        personCity: { label: "City", ctor: StringFieldModel, personal: "address" },
        personState: { label: "State", ctor: OptionFieldModel, personal: "address" },
        personZipCode: { label: "Zip", ctor: StringFieldModel, personal: "address" }
    });

    readonly vehicleSection: SectionDefinition<VehicleSectionModel> = DefinitionFactory.section<VehicleSectionModel>("vehicle-section", this.warningPage, VehicleSectionModel, { title: "Vehicle" });
    readonly vehicleFields = defineFields(this.vehicleSection, {
        vehicleYear: { label: "Year", ctor: NumberFieldModel },
        vehicleMake: { label: "Make", ctor: OptionFieldModel },
        vehicleModel: { label: "Model", ctor: OptionFieldModel },
        vehiclePlate: { label: "Plate #", ctor: StringFieldModel, dictationNames: ["plate", "tag"], personal: "vehicle" },
        vehiclePlateState: { label: "Plate State", ctor: OptionFieldModel }
    });

    readonly stopSection: SectionDefinition<StopSectionModel> = DefinitionFactory.section<StopSectionModel>("stop-section", this.warningPage, StopSectionModel, { title: "Stop" });
    readonly stopFields = defineFields(this.stopSection, {
        stopDate: { label: "Date", ctor: StringFieldModel },
        stopTime: { label: "Time", ctor: StringFieldModel },
        stopLocation: { label: "Location", ctor: StringFieldModel }
    });

    // at least one reason is checked, and Other owes its text
    readonly reasonSection: SectionDefinition<ReasonSectionModel> = DefinitionFactory.section<ReasonSectionModel>("reason-section", this.warningPage, ReasonSectionModel, { title: "Reason" });
    readonly reasonFields = defineFields(this.reasonSection, {
        reasonSpeeding: { label: "Speeding", ctor: BooleanFieldModel },
        reasonLaneUse: { label: "Improper Lane Use", ctor: BooleanFieldModel },
        reasonEquipment: { label: "Defective Equipment", ctor: BooleanFieldModel },
        reasonSeatBelt: { label: "Seat Belt", ctor: BooleanFieldModel },
        reasonOther: { label: "Other (Specify)", ctor: BooleanFieldModel, dictationLabel: false, dictationNames: ["other"] },
        reasonOtherSpecify: { label: "Specify", ctor: StringFieldModel, dictationNames: ["specify"] }
    });

    readonly officerSection: SectionDefinition<OfficerSectionModel> = DefinitionFactory.section<OfficerSectionModel>("officer-section", this.warningPage, OfficerSectionModel, { title: "Officer" });
    readonly officerFields = defineFields(this.officerSection, {
        officerName: { label: "Officer", ctor: StringFieldModel },
        officerBadgeNumber: { label: "Badge #", ctor: StringFieldModel, dictationNames: ["badge"] },
        // stamped and closed as the warning is issued
        officerIssuedDate: { label: "Issued Date", ctor: StringFieldModel },
        officerIssuedTime: { label: "Issued Time", ctor: StringFieldModel }
    });

    // declared last so that every field group above is initialized before the rules referencing them are built.
    readonly ruleCollection: RuleCollection = createRuleCollection(this);
    readonly behaviorCollection: BehaviorCollection = createBehaviorCollection(this);
}
