import { FieldModel, FieldModelConstructor, FieldTextCase, TValueType } from "./field";
import { FieldDefinition, FieldNumbering, PersonalInformationKind } from "./field-definition";
import { FormDefinition } from "./form-definition";
import { FormModel, FormModelConstructor } from "./form";
import { IPageDefinitionOptions, PageDefinition } from "./page-definition";
import { PageModel, PageModelConstructor } from "./page";
import { ISchema } from "./schema";
import { ISectionCollectionDefinitionOptions, SectionCollectionDefinition } from "./section-collection-definition";
import { ISectionDefinitionOptions, AnySectionDefinition, SectionDefinition } from "./section-definition";
import { SectionModel, SectionModelConstructor } from "./section";

/** Describes a single field to be created by `defineFields`. */
export interface FieldDescriptor<TField extends FieldModel<TValueType> = FieldModel<any>> {
    /** The labe for the field. */
    readonly label: string;
    /** The constructor used to construct a new field instance. */
    readonly ctor: FieldModelConstructor<TField>;
    /** Whether dictation hears the field's label; true by default. */
    readonly dictationLabel?: boolean;
    /** Other names dictation knows the field by, beside its label. */
    readonly dictationNames?: ReadonlyArray<string>;
    /** Guidance no rule gives, shown under the box in the wizard, such as "As shown on the license". */
    readonly hint?: string;
    /** Overrides the field's wire name when it can't be mechanically derived from the spec's key. */
    readonly name?: string;
    /** Who supplies the box's number: the form, as a crash report numbers its people and units (`FormModel.numberPages`), or the host, as it deals a citation's ticket numbers (`assignNumbers`). */
    readonly numberedBy?: FieldNumbering;
    /** What kind of personal information the box holds; none for a box holding nothing personal. A tick box takes none, since it can't be blacked out. */
    readonly personal?: PersonalInformationKind;
    /** Whether a text field keeps its value in capitals; defaults to uppercase, "none" for free text such as a narrative. */
    readonly textCase?: FieldTextCase;
}

type FieldDefinitionsOf<TSpecs extends Record<string, FieldDescriptor>> = {
    [K in keyof TSpecs]: TSpecs[K] extends FieldDescriptor<infer TField> ? FieldDefinition<TField> : never;
};

function camelToKebab(value: string): string {
    return value.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
}

/** Centralizes construction of the Form/Page/Section definition tree. */
export class DefinitionFactory {
    static form<TForm extends FormModel<any>>(name: string, ctor: FormModelConstructor<TForm>, schema: ISchema): FormDefinition<TForm> {
        return new FormDefinition<TForm>(name, ctor, schema);
    }

    static page<TPage extends PageModel>(name: string, form: FormDefinition<FormModel<any>>, ctor: PageModelConstructor<TPage>, options?: IPageDefinitionOptions): PageDefinition<TPage> {
        return new PageDefinition<TPage>(name, form, ctor, options);
    }

    static section<TSection extends SectionModel>(name: string, page: PageDefinition<PageModel>, ctor: SectionModelConstructor<TSection>, options?: ISectionDefinitionOptions): SectionDefinition<TSection> {
        return new SectionDefinition<TSection>(name, page, ctor, options);
    }

    /** A section that repeats `count` times within the page -- a passenger table's rows, say -- rather than holding one instance. */
    static sectionCollection<TSection extends SectionModel>(name: string, page: PageDefinition<PageModel>, ctor: SectionModelConstructor<TSection>, count: number, options?: ISectionCollectionDefinitionOptions): SectionCollectionDefinition<TSection> {
        return new SectionCollectionDefinition<TSection>(name, page, ctor, count, options);
    }
}

/** Declares a group of fields on a section, or section collection, in one call, keyed by property name. */
export function defineFields<TSpecs extends Record<string, FieldDescriptor>>(section: AnySectionDefinition, specs: TSpecs): FieldDefinitionsOf<TSpecs> {
    const result = {} as FieldDefinitionsOf<TSpecs>;

    for (const key of Object.keys(specs) as (keyof TSpecs & string)[]) {
        const spec = specs[key];
        const name = spec.name ?? camelToKebab(key);
        (result as Record<string, FieldDefinition<FieldModel<TValueType>>>)[key] = new FieldDefinition(name, spec.label, section, spec.ctor, { dictationLabel: spec.dictationLabel, dictationNames: spec.dictationNames, hint: spec.hint, numberedBy: spec.numberedBy, personal: spec.personal, textCase: spec.textCase });
    }

    return result;
}
