import { FieldModel, TValueType } from "../models/field";
import { AnyFieldDefinition } from "../models/field-definition";
import { FieldBehavior, IFieldBehavior, IFieldBehaviorContext } from "./field-behavior";

/** Defines a behavior emptying a box when a field it watches changes. */
export interface IClearFieldBehavior extends IFieldBehavior {
    /** The field whose change empties the box. */
    readonly watched: AnyFieldDefinition;
}

/** Empties a box when a field it watches changes, as a new make leaves its model behind; never on arrival, nor when the same edit answered the box. */
export class ClearFieldBehavior extends FieldBehavior implements IClearFieldBehavior {
    readonly watched: AnyFieldDefinition;

    constructor(field: AnyFieldDefinition, watched: AnyFieldDefinition) {
        super(field);

        this.watched = watched;
    }

    public apply(field: FieldModel<TValueType>, { isAnswered, previous }: IFieldBehaviorContext): FieldModel<TValueType> {
        return !previous || isAnswered || field.getIsEmpty() ? field : field.setDefaultValue();
    }

    public getWatchedFields(): ReadonlyArray<AnyFieldDefinition> {
        return [this.watched];
    }
}
