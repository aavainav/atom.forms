import {
    defineFields,
    IPageLink,
    ISchema,
    BehaviorCollection,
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

import { DemoCrashFormModel } from "./demo-crash-form";
import { createBehaviorCollection } from "./demo-crash-behaviors";
import { createRuleCollection } from "./demo-crash-rules";

import { CollisionPageModel } from "./collision-page/collision-page";
import { CollisionSectionModel } from "./collision-page/collision-section";
import { ConditionsSectionModel } from "./collision-page/conditions-section";
import { HeaderSectionModel } from "./collision-page/header-section";
import { OfficerSectionModel } from "./collision-page/officer-section";
import { DiagramSectionModel } from "./narrative-page/diagram-section";
import { NarrativePageModel } from "./narrative-page/narrative-page";
import { NarrativeSectionModel } from "./narrative-page/narrative-section";
import { PassengersSectionModel } from "./person-page/passengers-section";
import { PersonHeaderSectionModel } from "./person-page/person-header-section";
import { PersonPageModel } from "./person-page/person-page";
import { PersonSectionModel } from "./person-page/person-section";
import { UnitHeaderSectionModel } from "./unit-page/unit-header-section";
import { UnitPageModel } from "./unit-page/unit-page";
import { VehicleSectionModel } from "./unit-page/vehicle-section";
import { ViolationsSectionModel } from "./unit-page/violations-section";

export interface IDemoCrashFormSchema extends ISchema {
    readonly collisionPage: PageDefinition<CollisionPageModel>;

    readonly headerSection: SectionDefinition<HeaderSectionModel>;
    readonly headerFields: {
        readonly headerReportNumber: FieldDefinition<StringFieldModel>;
    };

    readonly collisionSection: SectionDefinition<CollisionSectionModel>;
    readonly collisionFields: {
        readonly collisionDate: FieldDefinition<StringFieldModel>;
        readonly collisionTime: FieldDefinition<StringFieldModel>;
        readonly collisionLocation: FieldDefinition<StringFieldModel>;
        readonly collisionCity: FieldDefinition<StringFieldModel>;
    };

    readonly conditionsSection: SectionDefinition<ConditionsSectionModel>;
    readonly conditionsFields: {
        readonly conditionsLight: FieldDefinition<OptionFieldModel>;
        readonly conditionsWeather: FieldDefinition<OptionFieldModel>;
    };

    readonly officerSection: SectionDefinition<OfficerSectionModel>;
    readonly officerFields: {
        readonly officerName: FieldDefinition<StringFieldModel>;
        readonly officerBadgeNumber: FieldDefinition<StringFieldModel>;
    };

    readonly personPage: PageDefinition<PersonPageModel>;

    readonly personHeaderSection: SectionDefinition<PersonHeaderSectionModel>;
    readonly personHeaderFields: {
        readonly personHeaderPersonNumber: FieldDefinition<StringFieldModel>;
        readonly personHeaderUnitNumber: FieldDefinition<StringFieldModel>;
        readonly personHeaderPersonId: FieldDefinition<HiddenFieldModel>;
        readonly personHeaderUnitId: FieldDefinition<HiddenFieldModel>;
    };

    readonly personSection: SectionDefinition<PersonSectionModel>;
    readonly personFields: {
        readonly personFirstName: FieldDefinition<StringFieldModel>;
        readonly personLastName: FieldDefinition<StringFieldModel>;
        readonly personDateOfBirth: FieldDefinition<StringFieldModel>;
        readonly personAddress: FieldDefinition<StringFieldModel>;
        readonly personCity: FieldDefinition<StringFieldModel>;
        readonly personState: FieldDefinition<OptionFieldModel>;
        readonly personZipCode: FieldDefinition<StringFieldModel>;
        readonly personInjuryStatus: FieldDefinition<OptionFieldModel>;
    };

    readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel>;
    readonly passengersFields: {
        readonly personNumber: FieldDefinition<StringFieldModel>;
        readonly unitNumber: FieldDefinition<StringFieldModel>;
        readonly firstName: FieldDefinition<StringFieldModel>;
        readonly lastName: FieldDefinition<StringFieldModel>;
        readonly dateOfBirth: FieldDefinition<StringFieldModel>;
        readonly seatingPosition: FieldDefinition<StringFieldModel>;
        readonly injuryStatus: FieldDefinition<OptionFieldModel>;
    };

    readonly unitPage: PageDefinition<UnitPageModel>;

    readonly unitHeaderSection: SectionDefinition<UnitHeaderSectionModel>;
    readonly unitHeaderFields: {
        readonly unitHeaderUnitNumber: FieldDefinition<StringFieldModel>;
        readonly unitHeaderUnitId: FieldDefinition<HiddenFieldModel>;
    };

    readonly vehicleSection: SectionDefinition<VehicleSectionModel>;
    readonly vehicleFields: {
        readonly vehicleYear: FieldDefinition<NumberFieldModel>;
        readonly vehicleMake: FieldDefinition<OptionFieldModel>;
        readonly vehicleModel: FieldDefinition<OptionFieldModel>;
        readonly vehiclePlate: FieldDefinition<StringFieldModel>;
        readonly vehiclePlateState: FieldDefinition<OptionFieldModel>;
    };

    readonly violationsSection: SectionCollectionDefinition<ViolationsSectionModel>;
    readonly violationsFields: {
        readonly statute: FieldDefinition<StringFieldModel>;
        readonly charge: FieldDefinition<StringFieldModel>;
    };

    readonly narrativePage: PageDefinition<NarrativePageModel>;

    readonly narrativeSection: SectionDefinition<NarrativeSectionModel>;
    readonly narrativeFields: {
        readonly narrativeText: FieldDefinition<StringFieldModel>;
    };

    readonly diagramSection: SectionDefinition<DiagramSectionModel>;
    readonly diagramFields: {
        readonly diagramContent: FieldDefinition<ExternalFieldModel>;
    };

    /** A person page points at its unit: every person has one, and the two are added and removed together. */
    readonly personUnitLink: IPageLink;

    /** What the boxes do as other answers change. */
    readonly behaviorCollection: BehaviorCollection;
    readonly ruleCollection: RuleCollection;
}

/** The demo crash report's definition tree: a collision page, a person page and a unit page for each vehicle, linked in pairs, and a narrative page. */
export class DemoCrashFormSchema extends Schema implements IDemoCrashFormSchema {
    readonly formDefinition: FormDefinition<DemoCrashFormModel> = DefinitionFactory.form<DemoCrashFormModel>("demo-crash-form", DemoCrashFormModel, this);

    readonly collisionPage: PageDefinition<CollisionPageModel> = DefinitionFactory.page<CollisionPageModel>("collision-page", this.formDefinition, CollisionPageModel, { title: "Collision" });

    readonly headerSection: SectionDefinition<HeaderSectionModel> = DefinitionFactory.section<HeaderSectionModel>("header-section", this.collisionPage, HeaderSectionModel, { title: "Report" });
    readonly headerFields = defineFields(this.headerSection, {
        headerReportNumber: { label: "Report #", ctor: StringFieldModel, dictationNames: ["report"], numberedBy: "host" }
    });

    readonly collisionSection: SectionDefinition<CollisionSectionModel> = DefinitionFactory.section<CollisionSectionModel>("collision-section", this.collisionPage, CollisionSectionModel, { title: "Collision" });
    readonly collisionFields = defineFields(this.collisionSection, {
        collisionDate: { label: "Date", ctor: StringFieldModel },
        collisionTime: { label: "Time", ctor: StringFieldModel },
        collisionLocation: { label: "Location", ctor: StringFieldModel },
        collisionCity: { label: "City", ctor: StringFieldModel }
    });

    readonly conditionsSection: SectionDefinition<ConditionsSectionModel> = DefinitionFactory.section<ConditionsSectionModel>("conditions-section", this.collisionPage, ConditionsSectionModel, { title: "Conditions" });
    readonly conditionsFields = defineFields(this.conditionsSection, {
        conditionsLight: { label: "Light", ctor: OptionFieldModel },
        conditionsWeather: { label: "Weather", ctor: OptionFieldModel }
    });

    readonly officerSection: SectionDefinition<OfficerSectionModel> = DefinitionFactory.section<OfficerSectionModel>("officer-section", this.collisionPage, OfficerSectionModel, { title: "Officer" });
    readonly officerFields = defineFields(this.officerSection, {
        officerName: { label: "Officer", ctor: StringFieldModel },
        officerBadgeNumber: { label: "Badge #", ctor: StringFieldModel, dictationNames: ["badge"] }
    });

    readonly personPage: PageDefinition<PersonPageModel> = DefinitionFactory.page<PersonPageModel>("person-page", this.formDefinition, PersonPageModel, { isRepeating: true, maxPages: 3, title: "Person" });

    readonly personHeaderSection: SectionDefinition<PersonHeaderSectionModel> = DefinitionFactory.section<PersonHeaderSectionModel>("person-header-section", this.personPage, PersonHeaderSectionModel, { title: "Person Number" });
    readonly personHeaderFields = defineFields(this.personHeaderSection, {
        personHeaderPersonNumber: { label: "Person #", ctor: StringFieldModel, numberedBy: "form" },
        personHeaderUnitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        // stamped once in PersonPageModel.initialize() so a person keeps the same id across every save
        personHeaderPersonId: { label: "Person Id", ctor: HiddenFieldModel },
        // the unit this person belongs to: that unit page's own unitHeaderUnitId
        personHeaderUnitId: { label: "Unit Link", ctor: HiddenFieldModel }
    });

    readonly personSection: SectionDefinition<PersonSectionModel> = DefinitionFactory.section<PersonSectionModel>("person-section", this.personPage, PersonSectionModel, { dictationName: "person", title: "Person" });
    readonly personFields = defineFields(this.personSection, {
        personFirstName: { label: "First Name", ctor: StringFieldModel },
        personLastName: { label: "Last Name", ctor: StringFieldModel },
        personDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel },
        personAddress: { label: "Address", ctor: StringFieldModel },
        personCity: { label: "City", ctor: StringFieldModel },
        personState: { label: "State", ctor: OptionFieldModel },
        personZipCode: { label: "Zip", ctor: StringFieldModel },
        personInjuryStatus: { label: "Injury", ctor: OptionFieldModel }
    });

    // the people riding with this person, numbered after them, in their unit
    readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel> = DefinitionFactory.sectionCollection<PassengersSectionModel>("passengers-section", this.personPage, PassengersSectionModel, 3, { dictationName: "passenger", itemTitle: "Passenger", title: "Passengers" });
    readonly passengersFields = defineFields(this.passengersSection, {
        personNumber: { label: "Person #", ctor: StringFieldModel, numberedBy: "form" },
        unitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        firstName: { label: "First Name", ctor: StringFieldModel },
        lastName: { label: "Last Name", ctor: StringFieldModel },
        dateOfBirth: { label: "Date of Birth", ctor: StringFieldModel },
        seatingPosition: { label: "Seat", ctor: StringFieldModel },
        injuryStatus: { label: "Injury", ctor: OptionFieldModel }
    });

    readonly unitPage: PageDefinition<UnitPageModel> = DefinitionFactory.page<UnitPageModel>("unit-page", this.formDefinition, UnitPageModel, { isRepeating: true, maxPages: 3, title: "Unit" });

    readonly unitHeaderSection: SectionDefinition<UnitHeaderSectionModel> = DefinitionFactory.section<UnitHeaderSectionModel>("unit-header-section", this.unitPage, UnitHeaderSectionModel, { title: "Unit Number" });
    readonly unitHeaderFields = defineFields(this.unitHeaderSection, {
        unitHeaderUnitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        // this unit page's own id, which its person's link holds; stamped as the page is created
        unitHeaderUnitId: { label: "Unit Id", ctor: HiddenFieldModel }
    });

    readonly vehicleSection: SectionDefinition<VehicleSectionModel> = DefinitionFactory.section<VehicleSectionModel>("vehicle-section", this.unitPage, VehicleSectionModel, { title: "Vehicle" });
    readonly vehicleFields = defineFields(this.vehicleSection, {
        vehicleYear: { label: "Year", ctor: NumberFieldModel },
        vehicleMake: { label: "Make", ctor: OptionFieldModel },
        vehicleModel: { label: "Model", ctor: OptionFieldModel },
        vehiclePlate: { label: "Plate #", ctor: StringFieldModel, dictationNames: ["plate", "tag"] },
        vehiclePlateState: { label: "Plate State", ctor: OptionFieldModel }
    });

    // the charges written against the unit's driver, a row each
    readonly violationsSection: SectionCollectionDefinition<ViolationsSectionModel> = DefinitionFactory.sectionCollection<ViolationsSectionModel>("violations-section", this.unitPage, ViolationsSectionModel, 2, { dictationName: "violation", itemTitle: "Violation", title: "Violations" });
    readonly violationsFields = defineFields(this.violationsSection, {
        statute: { label: "Statute", ctor: StringFieldModel },
        charge: { label: "Charge", ctor: StringFieldModel }
    });

    readonly narrativePage: PageDefinition<NarrativePageModel> = DefinitionFactory.page<NarrativePageModel>("narrative-page", this.formDefinition, NarrativePageModel, { title: "Narrative" });

    readonly narrativeSection: SectionDefinition<NarrativeSectionModel> = DefinitionFactory.section<NarrativeSectionModel>("narrative-section", this.narrativePage, NarrativeSectionModel, { title: "Narrative" });
    readonly narrativeFields = defineFields(this.narrativeSection, {
        // free text, kept as written
        narrativeText: { label: "Narrative", ctor: StringFieldModel, textCase: "none" }
    });

    readonly diagramSection: SectionDefinition<DiagramSectionModel> = DefinitionFactory.section<DiagramSectionModel>("diagram-section", this.narrativePage, DiagramSectionModel, { title: "Diagram" });
    readonly diagramFields = defineFields(this.diagramSection, {
        diagramContent: { label: "Diagram", ctor: ExternalFieldModel }
    });

    readonly personUnitLink: IPageLink = { from: this.personHeaderFields.personHeaderUnitId, isPaired: true, to: this.unitHeaderFields.unitHeaderUnitId };

    // declared last so that every field group above is initialized before the rules referencing them are built.
    readonly ruleCollection: RuleCollection = createRuleCollection(this);
    readonly behaviorCollection: BehaviorCollection = createBehaviorCollection(this);
}
