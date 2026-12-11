import { FieldModel, TValueType } from "../models/field";
import { AnyFieldDefinition } from "../models/field-definition";
import { Condition } from "../validation/condition";
import { FieldBehavior, IFieldBehavior, IFieldBehaviorContext } from "./field-behavior";

/** How a closing box treats what it holds. */
export interface ICloseFieldBehaviorOptions {
    /** Whether the box is emptied as it closes; never on arrival, so a loaded record keeps its own. */
    readonly clearsWhenClosed?: boolean;
}

/** Defines a behavior closing a box until a condition holds. */
export interface ICloseFieldBehavior extends IFieldBehavior {
    /** Whether the box is emptied as it closes. */
    readonly clearsWhenClosed: boolean;
    /** What has to hold, read on the box's own page and row, for the box to be open. */
    readonly opensWhen: Condition;
}

/** Closes a box for "answer" until its condition holds, as a model waits for its make. */
export class CloseFieldBehavior extends FieldBehavior implements ICloseFieldBehavior {
    readonly clearsWhenClosed: boolean;
    readonly opensWhen: Condition;

    constructor(field: AnyFieldDefinition, opensWhen: Condition, options: ICloseFieldBehaviorOptions = {}) {
        super(field);

        this.clearsWhenClosed = options.clearsWhenClosed ?? false;
        this.opensWhen = opensWhen;
    }

    public apply(field: FieldModel<TValueType>, { next, previous }: IFieldBehaviorContext): FieldModel<TValueType> {
        const isOpen = this.opensWhen.isSatisfied(next);
        // emptied only as it closes, never on arrival
        const isClosing = !isOpen && !!previous && this.opensWhen.isSatisfied(previous);
        const kept = this.clearsWhenClosed && isClosing ? field.setDefaultValue() : field;

        return kept.setDisabled("answer", !isOpen);
    }

    public getWatchedFields(): ReadonlyArray<AnyFieldDefinition> {
        return this.opensWhen.getFields();
    }
}
