import { BooleanFieldModel } from "../models/boolean-field";
import { ExternalFieldModel } from "../models/external-field";
import { FieldModel, IExternalContent, IOptionValue, TValueType } from "../models/field";
import { FieldDefinition } from "../models/field-definition";
import { FormModel, FormStatus } from "../models/form";
import { HiddenFieldModel } from "../models/hidden-field";
import { NumberFieldModel } from "../models/number-field";
import { OptionFieldModel } from "../models/option-field";
import { SectionModel } from "../models/section";
import { StringFieldModel } from "../models/string-field";
import { IWorkflowStamp } from "../models/workflow";

/** Maps a contract field's own value type to the concrete `FieldModel` capable of holding it; a string is a text box's, or a hidden reference's. */
export type FieldModelFor<T> =
    T extends IOptionValue ? OptionFieldModel :
    T extends IExternalContent ? ExternalFieldModel :
    T extends boolean | boolean[] ? BooleanFieldModel :
    T extends number | number[] ? NumberFieldModel :
    T extends string | string[] ? StringFieldModel | HiddenFieldModel :
    never;

/** A form's data contract while it is being built up, before it is handed out as readonly. */
export type FormValues<TData> = { -readonly [TKey in keyof TData]: TData[TKey] };

/** Mirrors a data contract's shape, marking whichever of its fields -- at any depth -- should come back locked rather than editable. */
export type ReadOnlyFields<TData> = {
    readonly [TKey in keyof TData]?: TData[TKey] extends ReadonlyArray<infer TItem>
        ? ReadonlyArray<ReadOnlyFields<TItem>>
        : TData[TKey] extends object
            ? ReadOnlyFields<TData[TKey]>
            : boolean;
};

/** The data a mapper populates a form from, and which of its own fields, if any, should come back locked rather than editable. */
export interface IPopulateData<TData extends object> {
    /** The record, in the shape the target form's own contract publishes. */
    readonly data: TData;
    /** Which of `data`'s own fields come back locked rather than editable. */
    readonly readOnlyFields?: ReadOnlyFields<TData>;
    /** The status the record was stored with, which the form takes -- and the lock it carries -- when it is populated. Without one the form keeps the status it was built with. */
    readonly status?: FormStatus;
    /** The workflow history the record was stored with. */
    readonly workflow?: IWorkflowStamp;
}

/** Translates between a form and the data contract it publishes. */
export interface IFormMapper<TForm extends FormModel<any>, TData extends object> {
    /** Returns the form's current values as its data contract, emitting every field the form owns. */
    extract(form: TForm): TData;
    /** Returns a new form with the data applied, leaving omitted keys alone; async for repeating pages, and `readOnlyFields` locks what `write` wires. */
    populate(form: TForm, input: IPopulateData<TData>): TForm | Promise<TForm>;
}

/** Reads fields into a record and writes a record into a section's fields; the base of form and page mappers. */
export abstract class FieldMapper {
    /** Assigns the field's value to `key`, answered or not; the field type must match the key's value type. */
    protected read<TTarget extends object, TKey extends keyof TTarget>(
        data: FormValues<TTarget>,
        key: TKey,
        field: FieldModelFor<NonNullable<TTarget[TKey]>>
    ): void {
        data[key] = <TTarget[TKey]>(field.getValue());
    }

    /** Returns the section with the field set from `data[key]`, unchanged when undefined, and disabled when `readOnlyFields` marks the key. */
    protected write<TSection extends SectionModel, TSource extends object, TKey extends keyof TSource>(
        section: TSection,
        definition: FieldDefinition<FieldModelFor<NonNullable<TSource[TKey]>>>,
        data: TSource,
        key: TKey,
        readOnlyFields?: ReadOnlyFields<TSource>
    ): TSection {
        const value = <TValueType | undefined>data[key];

        if (value === undefined) {
            return section;
        }

        let field = section.get<FieldModel<TValueType>>(definition).setValue(value);
        if (readOnlyFields?.[key]) {
            field = field.setDisabled("host", true);
        }

        return section.set(definition, field);
    }
}

/** Base for a form's hand-written mapper, supplying the `read`/`write` field primitives. */
export abstract class FormMapper<TForm extends FormModel<any>, TData extends object> extends FieldMapper implements IFormMapper<TForm, TData> {
    abstract extract(form: TForm): TData;
    abstract populate(form: TForm, input: IPopulateData<TData>): TForm | Promise<TForm>;
}
