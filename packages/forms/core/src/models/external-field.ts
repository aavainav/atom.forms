import { FieldModel, IExternalContent, IField } from "./field";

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

    public setDefaultValue(): this {
        return this.setValue(null);
    }
}
