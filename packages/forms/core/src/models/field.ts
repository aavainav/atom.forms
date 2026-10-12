import { withChanges } from "../utils/clone";
import { RuleIssueSeverity } from "../validation/rule-issue";

export type FieldModelConstructor<T> = new (field: IField) => T;

/** Represents a value/description pair */
export interface IOptionValue {
    readonly value: string;
    readonly description: string;
}

/** What a third-party editor hands back: a picture to show and print, and what reopens it. */
export interface IExternalContent {
    /** What an image shows: a data URL, or a URL the host serves; SVG or PNG. */
    readonly image: string;
    /** The vendor's own document, so the drawing reopens rather than starting over. */
    readonly source?: string;
    /** The product that made it; a source reopens only in its own. */
    readonly vendor: string;
}

export type TValueType = string | number | boolean | string[] | number[] | boolean[] | IOptionValue | IExternalContent | null;

/** Describes the raw shape of a field, as provided to a `FieldModel` constructor. */
export interface IField {
    /** The unique identifier of the field. */
    readonly id?: string;
    /** The display label for the field. */
    readonly label: string;
    /** The name of the field. */
    readonly name: string;
    /** The current value of the field. */
    readonly value: TValueType;

    /** Whether the field is enabled for editing. */
    readonly isEnabled?: boolean;
    /** The worst issue validation found on the field -- an error or a warning -- or none. */
    readonly issueSeverity?: RuleIssueSeverity;
}

/** Defines the model of a form field. */
export interface IFieldModel<TValue extends TValueType> extends IField {
    readonly id?: string;
    readonly label: string;
    readonly name: string;
    readonly value: TValueType;

    readonly isEnabled?: boolean;
    readonly issueSeverity?: RuleIssueSeverity;

    /** Returns whether the field's value is empty. */
    getIsEmpty(): boolean;
    /** Returns whether the field is enabled for editing. */
    getIsEnabled(): boolean;
    /** Returns the worst issue validation found on the field, or none. */
    getIssueSeverity(): RuleIssueSeverity | undefined;
    /** Returns the field's current value. */
    getValue(): TValue;
    /** Returns a new field with its value reset to the type's default. */
    setDefaultValue(): this;
    /** Returns a new field with the given enabled state. */
    setIsEnabled(isEnabled: boolean): this;
    /** Returns a new field marked with the worst issue validation found on it, or with none. */
    setIssueSeverity(issueSeverity: RuleIssueSeverity | undefined): this;
    /** Returns a new field with the given value. */
    setValue(value: TValue): this;
}

/** Represents an abstract model for a form field. */
export abstract class FieldModel<TValue extends TValueType> implements IFieldModel<TValue> {
    public readonly id?: string = crypto.randomUUID();
    public readonly name: string;
    public readonly label: string;

    public readonly value: TValue;

    public readonly isEnabled?: boolean = true;
    public readonly issueSeverity?: RuleIssueSeverity;

    constructor(field: IField) {
        this.name = field.name;
        this.label = field.label;

        this.value = <TValue>field.value;
    }

    public getIsEmpty(): boolean {
        return this.value === null || this.value === undefined || this.value === "" || this.value === false;
    }

    public getIsEnabled(): boolean {
        return this.isEnabled!;
    }

    public getIssueSeverity(): RuleIssueSeverity | undefined {
        return this.issueSeverity;
    }

    public getValue(): TValue {
        return <TValue>this.value;
    }

    abstract setDefaultValue(): this;

    public setIsEnabled(isEnabled: boolean): this {
        return withChanges(this, { isEnabled });
    }

    public setIssueSeverity(issueSeverity: RuleIssueSeverity | undefined): this {
        return withChanges(this, { issueSeverity });
    }

    public setValue(value: TValue): this {
        return withChanges(this, { value });
    }
}
