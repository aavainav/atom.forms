import { FieldModel, FieldTextCase, IField } from "./field";

type StringValueType = string | string[];

/** Defines the model of a string field in a form. */
export interface IStringField extends IField {
    readonly value: StringValueType;
}

/** Represents a model for a string field in a form; one kept in capitals takes every value in capitals, however it arrives. */
export class StringFieldModel extends FieldModel<StringValueType> implements IStringField {
    public readonly textCase: FieldTextCase;
    public readonly value: StringValueType = "";

    constructor(field: IField) {
        super(field);
        // set here, after the class fields, which would otherwise overwrite it
        this.textCase = field.textCase ?? "none";
    }

    public setDefaultValue(): this {
        return this.setValue("");
    }

    public setValue(value: StringValueType): this {
        return super.setValue(this.textCase === "uppercase" ? this.toUppercase(value) : value);
    }

    private toUppercase(value: StringValueType): StringValueType {
        return Array.isArray(value) ? value.map(item => item.toUpperCase()) : value.toUpperCase();
    }
}
