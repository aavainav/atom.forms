import { FieldModel, IExternalContent, IField, IFieldModel } from "./field";

/** Defines the model of a field whose content a third-party editor makes. */
export interface IExternalField extends IField {
    readonly value: IExternalContent | null;
}

/** Represents a field whose content is made in an editor the host opens -- a collision diagram, say. */
export class ExternalFieldModel extends FieldModel<IExternalContent | null> implements IExternalField {
    public readonly value: IExternalContent | null = null;

    /** A picture reads as "Drawing". */
    public describeValue(): string | undefined {
        return this.getIsEmpty() ? undefined : "Drawing";
    }

    /** Empty until an editor has handed back a picture. */
    public getIsEmpty(): boolean {
        return !this.value?.image;
    }

    /** The same drawing when the picture, the vendor's document and the vendor all match. */
    public hasSameValue(other: IFieldModel<IExternalContent | null>): boolean {
        const value = other.getValue();

        if (!this.value || !value) {
            return this.value === value;
        }

        return this.value.image === value.image && this.value.source === value.source && this.value.vendor === value.vendor;
    }

    public setDefaultValue(): this {
        return this.setValue(null);
    }
}
