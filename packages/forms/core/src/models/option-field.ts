import { FieldModel, IField, IFieldModel, IOptionValue } from "./field";

const defaultValue: IOptionValue = { value: "", description: "" };

/** Defines the model of a code/description option field in a form. */
export interface IOptionField extends IField {
    /** The value of an option field, which is a value/description pair. */
    readonly value: IOptionValue;
}

/** Represents a model for a code/description option field in a form. */
export class OptionFieldModel extends FieldModel<IOptionValue> implements IOptionField {
    public readonly value: IOptionValue = defaultValue;

    /** An option reads as its description, or its code when it has none. */
    public describeValue(): string | undefined {
        return this.getIsEmpty() ? undefined : (this.value.description || this.value.value);
    }

    /** An option field always holds a value/description pair, so emptiness is decided when both value and description are empty. */
    public getIsEmpty(): boolean {
        return !this.value?.value && !this.value?.description;
    }

    /** Two options are the same answer when both halves are, whichever order their keys came in. */
    public hasSameValue(other: IFieldModel<IOptionValue>): boolean {
        return this.value.value === other.getValue().value && this.value.description === other.getValue().description;
    }

    public setDefaultValue(): this {
        return this.setValue(defaultValue);
    }
}
