import {
    defineFields,
    IPageLink,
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
import { createBehaviorCollection } from "../../../models/demo-crash-behaviors";
import { createRuleCollection } from "../../../models/demo-crash-rules";
import { IDemoCrashFormSchema as IBaseFormSchema } from "../../../models/demo-crash-schema";

import { CollisionPageModel } from "../../../models/collision-page/collision-page";
import { CollisionSectionModel } from "../../../models/collision-page/collision-section";
import { ConditionsSectionModel } from "../../../models/collision-page/conditions-section";
import { HeaderSectionModel } from "../../../models/collision-page/header-section";
import { OfficerSectionModel } from "../../../models/collision-page/officer-section";
import { DiagramSectionModel } from "../../../models/narrative-page/diagram-section";
import { NarrativePageModel } from "../../../models/narrative-page/narrative-page";
import { NarrativeSectionModel } from "../../../models/narrative-page/narrative-section";
import { PassengersSectionModel } from "../../../models/person-page/passengers-section";
import { PersonHeaderSectionModel } from "../../../models/person-page/person-header-section";
import { PersonPageModel } from "../../../models/person-page/person-page";
import { PersonSectionModel } from "../../../models/person-page/person-section";
import { UnitHeaderSectionModel } from "../../../models/unit-page/unit-header-section";
import { UnitPageModel } from "../../../models/unit-page/unit-page";
import { ViolationsSectionModel } from "../../../models/unit-page/violations-section";
import { VehicleSectionModel } from "./unit-page/vehicle-section";

/** Rev. 10/2026's schema: the base's, with its own vehicle section. */
export interface IDemoCrashFormSchema extends Omit<IBaseFormSchema, "vehicleFields" | "vehicleSection"> {
    readonly vehicleSection: SectionDefinition<VehicleSectionModel>;
    readonly vehicleFields: {
        readonly vehicleYear: FieldDefinition<NumberFieldModel>;
        readonly vehicleMake: FieldDefinition<OptionFieldModel>;
        readonly vehicleModel: FieldDefinition<OptionFieldModel>;
        readonly vehiclePlate: FieldDefinition<StringFieldModel>;
        readonly vehiclePlateType: FieldDefinition<OptionFieldModel>;
    };
}

/** Rev. 10/2026's definition tree: every page and section from the base's models but the vehicle, which is the edition's own. */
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
        personFirstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        personLastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        personDateOfBirth: { label: "Date of Birth", ctor: StringFieldModel, personal: "person" },
        personAddress: { label: "Address", ctor: StringFieldModel, personal: "address" },
        personCity: { label: "City", ctor: StringFieldModel, personal: "address" },
        personState: { label: "State", ctor: OptionFieldModel, personal: "address" },
        personZipCode: { label: "Zip", ctor: StringFieldModel, personal: "address" },
        personInjuryStatus: { label: "Injury", ctor: OptionFieldModel, personal: "medical" }
    });

    // the people riding with this person, numbered after them, in their unit
    readonly passengersSection: SectionCollectionDefinition<PassengersSectionModel> = DefinitionFactory.sectionCollection<PassengersSectionModel>("passengers-section", this.personPage, PassengersSectionModel, 3, { dictationName: "passenger", itemTitle: "Passenger", title: "Passengers" });
    readonly passengersFields = defineFields(this.passengersSection, {
        personNumber: { label: "Person #", ctor: StringFieldModel, numberedBy: "form" },
        unitNumber: { label: "Unit #", ctor: StringFieldModel, numberedBy: "form" },
        firstName: { label: "First Name", ctor: StringFieldModel, personal: "person" },
        lastName: { label: "Last Name", ctor: StringFieldModel, personal: "person" },
        dateOfBirth: { label: "Date of Birth", ctor: StringFieldModel, personal: "person" },
        seatingPosition: { label: "Seat", ctor: StringFieldModel },
        injuryStatus: { label: "Injury", ctor: OptionFieldModel, personal: "medical" }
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
        vehiclePlate: { label: "Plate #", ctor: StringFieldModel, dictationNames: ["plate", "tag"], personal: "vehicle" },
        vehiclePlateType: { label: "Plate Type", ctor: OptionFieldModel }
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
        narrativeText: { label: "Narrative", ctor: StringFieldModel, personal: "narrative", textCase: "none" }
    });

    readonly diagramSection: SectionDefinition<DiagramSectionModel> = DefinitionFactory.section<DiagramSectionModel>("diagram-section", this.narrativePage, DiagramSectionModel, { title: "Diagram" });
    readonly diagramFields = defineFields(this.diagramSection, {
        // it can show anything the narrative tells, so it is withheld with it
        diagramContent: { label: "Diagram", ctor: ExternalFieldModel, personal: "narrative" }
    });

    readonly personUnitLink: IPageLink = { from: this.personHeaderFields.personHeaderUnitId, isPaired: true, to: this.unitHeaderFields.unitHeaderUnitId };

    // declared last so that every field group above is initialized before the rules referencing them are built.
    readonly ruleCollection: RuleCollection = createRuleCollection(this);
    readonly behaviorCollection: BehaviorCollection = createBehaviorCollection(this);
}
