import { BooleanFieldModel } from "./boolean-field";
import { IDefinition, Definition } from "./definition";
import { FieldModel, FieldModelConstructor, FieldTextCase, TValueType as FieldValue } from "./field";
import { PageModel } from "./page";
import { PageDefinition } from "./page-definition";
import { AnySectionDefinition } from "./section-definition";

export type TValueType = string | number | boolean | string[] | number[] | boolean[] | any;

/** The definition of a field of any type. */
export type AnyFieldDefinition = FieldDefinition<FieldModel<FieldValue>>;

/** Who supplies a box's number: the form, from where its page sits, or the host, from a sequence it keeps. */
export type FieldNumbering = "form" | "host";

/** What kind of personal information a box holds: "address" any part of where a person lives (street, city, state or zip), "insurance" their insurer or policy number, "medical" an injury, its treatment or a test result, "narrative" the narrative or another written box that can name anyone, "person" who someone is (their name, date of birth, license or other identity number, phone or email), "vehicle" what identifies their vehicle (plate or VIN). */
export type PersonalInformationKind = "address" | "insurance" | "medical" | "narrative" | "person" | "vehicle";

/** What a field definition can be told beyond its name, label and type. */
export interface IFieldDefinitionOptions {
    /** Whether dictation hears the field's label as one of its names; true by default, false for a label like "Yes" that would catch other words. */
    readonly dictationLabel?: boolean;
    /** Other names dictation knows the field by, beside its label, such as ["tag"] for "Plate #". */
    readonly dictationNames?: ReadonlyArray<string>;
    /** Guidance no rule gives, shown under the box in the wizard, such as "As shown on the license". */
    readonly hint?: string;
    /** Who supplies the box's number, typed by nobody; none for a box the officer fills. */
    readonly numberedBy?: FieldNumbering;
    /** What kind of personal information the box holds; none for a box holding nothing personal. A tick box takes none, since it can't be blacked out. */
    readonly personal?: PersonalInformationKind;
    /** Whether a text field keeps its value in capitals; defaults to uppercase, "none" for free text such as a narrative. */
    readonly textCase?: FieldTextCase;
}

/** Defines the definition of a field within a section. */
export interface IFieldDefinition extends IDefinition {
    /** Whether dictation hears the field's label as one of its names; when not, only its `dictationNames` reach it. */
    readonly dictationLabel: boolean;
    /** Other names dictation knows the field by, beside its label; none when its label says it well enough. */
    readonly dictationNames: ReadonlyArray<string>;
    /** Guidance no rule gives, shown under the box in the wizard; none for most fields. */
    readonly hint?: string;
    /** The display label for the field. */
    readonly label: string;
    /** Who supplies the box's number: the form, from where its page sits and again as pages move (`FormModel.numberPages`), or the host, once, from a sequence it keeps (`assignNumbers`). Either way it says nothing about whether its section holds anything. */
    readonly numberedBy?: FieldNumbering;
    /** What kind of personal information the box holds; none for a box holding nothing personal. */
    readonly personal?: PersonalInformationKind;
    /** Whether a text field keeps its value in capitals, however it arrives: typed, dictated, loaded, preset or dropped. */
    readonly textCase: FieldTextCase;

    /** Returns the section, or section collection, definition that this field belongs to. */
    getSectionDefinition(): AnySectionDefinition;
    /** Returns the page definition that this field's section belongs to. */
    getPageDefinition(): PageDefinition<PageModel>;
    /** Creates a new field model instance from this definition, locked by the form when its number is given (`numberedBy`). */
    createNew(): FieldModel<TValueType>;
}

/** Represents the definition of a field within a section. */
export class FieldDefinition<TField extends FieldModel<TValueType>> extends Definition implements IFieldDefinition {
    public readonly dictationLabel: boolean;
    public readonly dictationNames: ReadonlyArray<string>;
    public readonly hint?: string;
    public readonly label: string;
    public readonly numberedBy?: FieldNumbering;
    public readonly personal?: PersonalInformationKind;
    public readonly textCase: FieldTextCase;

    constructor(
        name: string,
        label: string,
        sectionDefinition: AnySectionDefinition,
        ctor: FieldModelConstructor<TField>,
        options: IFieldDefinitionOptions = {}) {
        super(
            name,
            ctor,
            sectionDefinition
        );

        // a tick box can't be drawn blacked out, so a tag would leave its answer on the page
        if (options.personal && ctor === BooleanFieldModel) {
            throw new Error(`FieldDefinition: '${name}' is a tick box, which can't be blacked out, so it can't be tagged as personal information.`);
        }

        this.dictationLabel = options.dictationLabel ?? true;
        this.dictationNames = options.dictationNames ?? [];
        this.hint = options.hint;
        this.label = label;
        this.numberedBy = options.numberedBy;
        this.personal = options.personal;
        this.textCase = options.textCase ?? "uppercase";
        sectionDefinition.registerField(this);
    }

    public getSectionDefinition(): AnySectionDefinition {
        return this.parent as AnySectionDefinition;
    }

    public getPageDefinition(): PageDefinition<PageModel> {
        return this.getSectionDefinition().getPageDefinition();
    }

    public createNew(): TField {
        const ctor = this.valueType as FieldModelConstructor<TField>;
        const field = new ctor({ label: this.label, name: this.name, textCase: this.textCase, value: "" });

        // a number the form or the host gives is never typed, so its box is locked from the start
        return this.numberedBy ? field.setDisabled("form", true) : field;
    }
}
