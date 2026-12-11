import { FieldModel, TValueType } from "../models/field";
import { AnyFieldDefinition } from "../models/field-definition";
import { IRuleContext } from "../validation/rule-context";

/** What a behavior sees as it runs for one box, on one page and row. */
export interface IFieldBehaviorContext {
    /** Whether the edit itself also answered the box, as a drop writes a make and its model together; never set by another behavior. */
    readonly isAnswered: boolean;
    /** The box's page and row as the behaviors before this one left them. */
    readonly next: IRuleContext;
    /** The box's page and row before the edit; undefined when it arrived with a new report, a loaded record or a new page. */
    readonly previous?: IRuleContext;
}

/** Defines something a box does as the answers it watches change. */
export interface IFieldBehavior {
    /** The box the behavior acts on. */
    readonly field: AnyFieldDefinition;

    /** Returns the box as the behavior leaves it, or the same instance to leave it alone. */
    apply(field: FieldModel<TValueType>, context: IFieldBehaviorContext): FieldModel<TValueType>;
    /** Returns the fields the behavior watches: it runs when one changes, after each has settled. */
    getWatchedFields(): ReadonlyArray<AnyFieldDefinition>;
}

/** Represents something a box does as the answers it watches change. */
export abstract class FieldBehavior implements IFieldBehavior {
    readonly field: AnyFieldDefinition;

    constructor(field: AnyFieldDefinition) {
        this.field = field;
    }

    public abstract apply(field: FieldModel<TValueType>, context: IFieldBehaviorContext): FieldModel<TValueType>;
    public abstract getWatchedFields(): ReadonlyArray<AnyFieldDefinition>;
}
