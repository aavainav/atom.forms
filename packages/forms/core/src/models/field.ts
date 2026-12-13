import { withChanges } from "../utils/clone";
import { IRuleIssue, RuleIssueSeverity } from "../validation/rule-issue";

export type FieldModelConstructor<T> = new (field: IField) => T;

/** Represents a value/description pair. */
export interface IOptionValue {
    /** The value. */
    readonly value: string;
    /** The description. */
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

/** What a field is marked with after a check: the worst issue found on it, its severity and what it says. */
export interface IFieldIssue extends Pick<IRuleIssue, "message" | "severity"> { }

export type TValueType = string | number | boolean | string[] | number[] | boolean[] | IOptionValue | IExternalContent | null;

/** Whether a text field keeps its value in capitals, or as given. */
export type FieldTextCase = "uppercase" | "none";

/** Why a field is closed, each set and cleared only by its own source: "answer" another answer on the form, "form" the form itself (its stamps, picks, drops and numbers), "host" the host's readOnlyFields, "mode" the form's mode, "page" a citation's later page, "workflow" a workflow's locked section. */
export type FieldDisabledReason = "answer" | "form" | "host" | "mode" | "page" | "workflow";

/** The reasons a box is locked in itself, so nobody may change it whatever else happens. */
const lockingReasons: ReadonlyArray<FieldDisabledReason> = ["form", "host", "workflow"];

/** Describes the raw shape of a field, as provided to a `FieldModel` constructor. */
export interface IField {
    /** The unique identifier of the field. */
    readonly id?: string;
    /** The display label for the field. */
    readonly label: string;
    /** The name of the field. */
    readonly name: string;
    /** Whether a text field keeps its value in capitals; none when left out. */
    readonly textCase?: FieldTextCase;
    /** The current value of the field. */
    readonly value: TValueType;

    /** Why the field is closed, each reason once; none while it is open. */
    readonly disabledReasons?: ReadonlyArray<FieldDisabledReason>;
    /** What the box asks for, said under it in the wizard: its own hint, then its rules' that apply now. */
    readonly hints?: ReadonlyArray<string>;
    /** Whether the box is blacked out: drawn as a bar in place of its value, which it keeps. */
    readonly isRedacted?: boolean;
    /** The worst issue the last check found on the field -- an error before a warning -- or none. */
    readonly issue?: IFieldIssue;
}

/** Defines the model of a form field. */
export interface IFieldModel<TValue extends TValueType> extends IField {
    readonly id?: string;
    readonly label: string;
    readonly name: string;
    readonly value: TValueType;

    readonly disabledReasons?: ReadonlyArray<FieldDisabledReason>;
    readonly hints?: ReadonlyArray<string>;
    readonly issue?: IFieldIssue;

    /** Returns the value as the officer reads it; undefined when empty. */
    describeValue(): string | undefined;
    /** Returns what the box asks for; none before the form has hinted it. */
    getHints(): ReadonlyArray<string>;
    /** Returns whether the field's value is empty. */
    getIsEmpty(): boolean;
    /** Returns whether the field is open for editing: no reason closes it. */
    getIsEnabled(): boolean;
    /** Returns whether the field is locked in itself -- by the form, the host or a workflow -- rather than closed by another answer, its page or the form's mode. */
    getIsLocked(): boolean;
    /** Returns whether the box is blacked out, drawn as a bar in place of its value. */
    getIsRedacted(): boolean;
    /** Returns the worst issue the last check found on the field, or none. */
    getIssue(): IFieldIssue | undefined;
    /** Returns the severity of the worst issue the last check found on the field, or none. */
    getIssueSeverity(): RuleIssueSeverity | undefined;
    /** Returns the field's current value. */
    getValue(): TValue;
    /** Returns whether the other field holds the same answer as this one. */
    hasSameValue(other: IFieldModel<TValue>): boolean;
    /** Returns a new field with its value reset to the type's default. */
    setDefaultValue(): this;
    /** Returns a new field closed or reopened for the reason given, keeping any other; the same field when nothing changes. */
    setDisabled(reason: FieldDisabledReason, isDisabled: boolean): this;
    /** Returns a new field with the hints given. */
    setHints(hints: ReadonlyArray<string>): this;
    /** Returns a new field marked with the issue given, or cleared of any. */
    setIssue(issue: IFieldIssue | undefined): this;
    /** Returns a new field blacked out, or drawn as usual again, keeping its value; the same field when nothing changes. */
    setRedacted(isRedacted: boolean): this;
    /** Returns a new field with the given value. */
    setValue(value: TValue): this;
}

/** Represents an abstract model for a form field. */
export abstract class FieldModel<TValue extends TValueType> implements IFieldModel<TValue> {
    public readonly id?: string = crypto.randomUUID();
    public readonly name: string;
    public readonly label: string;

    public readonly value: TValue;

    public readonly disabledReasons?: ReadonlyArray<FieldDisabledReason> = [];
    public readonly hints?: ReadonlyArray<string>;
    public readonly isRedacted?: boolean;
    public readonly issue?: IFieldIssue;

    constructor(field: IField) {
        this.name = field.name;
        this.label = field.label;

        this.value = <TValue>field.value;
    }

    public describeValue(): string | undefined {
        if (this.getIsEmpty()) {
            return undefined;
        }

        const value = this.getValue();
        return Array.isArray(value) ? value.join(", ") : String(value);
    }

    public getHints(): ReadonlyArray<string> {
        return this.hints ?? [];
    }

    public getIsEmpty(): boolean {
        return this.value === null || this.value === undefined || this.value === "" || this.value === false;
    }

    public getIsEnabled(): boolean {
        return this.disabledReasons!.length === 0;
    }

    public getIsLocked(): boolean {
        return this.disabledReasons!.some(reason => lockingReasons.includes(reason));
    }

    public getIsRedacted(): boolean {
        return this.isRedacted ?? false;
    }

    public getIssue(): IFieldIssue | undefined {
        return this.issue;
    }

    public getIssueSeverity(): RuleIssueSeverity | undefined {
        return this.issue?.severity;
    }

    public getValue(): TValue {
        return <TValue>this.value;
    }

    /** The same when the values are equal, a list item by item, in order. */
    public hasSameValue(other: IFieldModel<TValue>): boolean {
        const value = this.value;
        const otherValue = other.getValue();

        if (Array.isArray(value) && Array.isArray(otherValue)) {
            return value.length === otherValue.length && value.every((item, index) => item === otherValue[index]);
        }

        return value === otherValue;
    }

    abstract setDefaultValue(): this;

    public setDisabled(reason: FieldDisabledReason, isDisabled: boolean): this {
        if (this.disabledReasons!.includes(reason) === isDisabled) {
            return this;
        }

        const disabledReasons = isDisabled ? [...this.disabledReasons!, reason] : this.disabledReasons!.filter(held => held !== reason);
        return withChanges(this, { disabledReasons });
    }

    public setHints(hints: ReadonlyArray<string>): this {
        return withChanges(this, { hints });
    }

    public setIssue(issue: IFieldIssue | undefined): this {
        return withChanges(this, { issue });
    }

    public setRedacted(isRedacted: boolean): this {
        if (this.getIsRedacted() === isRedacted) {
            return this;
        }

        return withChanges(this, { isRedacted });
    }

    public setValue(value: TValue): this {
        return withChanges(this, { value });
    }
}
