import { IOptionValue, FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { IRuleContext } from "../rule-context";
import { Condition, ICondition } from "../condition";

/** Defines how a field's value is compared against a condition's expected value. */
export enum ComparisonOperator {
    /** The field holds the given value; an option field is compared by its code. */
    equals = 0,
    /** The field does not hold the given value; a blank field holds none. */
    notEquals = 1,
    /** The field is blank, by its own notion of blank: a number field's zero is not. */
    isEmpty = 2,
    /** The field holds a value. */
    isNotEmpty = 3,
    /** The field holds one of the listed codes. */
    in = 4,
    /** The field holds none of the listed codes; a blank field holds none. */
    notIn = 5
}

/** What a condition compares a field's value against: one value, or the plain codes `in` and `notIn` look among. */
export type ConditionValue = TValueType | ReadonlyArray<string | number>;

/** Defines a condition that compares a field's value against an expected value. */
export interface IFieldValueCondition extends ICondition {
    /** The definition of the field this condition reads. */
    readonly fieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    /** The operator used to compare the field's value. */
    readonly operator: ComparisonOperator;
    /** The value the field's value is compared against, for the operators that take one; a list of codes for `in` and `notIn`. */
    readonly value?: ConditionValue;
}

/** Represents a condition that compares a field's value against an expected value. */
export class FieldValueCondition extends Condition implements IFieldValueCondition {
    readonly fieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    readonly operator: ComparisonOperator;
    readonly value?: ConditionValue;

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, operator: ComparisonOperator.equals | ComparisonOperator.notEquals, value: TValueType);
    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, operator: ComparisonOperator.isEmpty | ComparisonOperator.isNotEmpty);
    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, operator: ComparisonOperator.in | ComparisonOperator.notIn, codes: ReadonlyArray<string | number>);
    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, operator: ComparisonOperator, value?: ConditionValue) {
        super(FieldValueCondition.name);

        this.fieldDefinition = fieldDefinition;
        this.operator = operator;
        this.value = value;
    }

    public getFields(): ReadonlyArray<AnyFieldDefinition> {
        return [this.fieldDefinition];
    }

    public isSatisfied(context: IRuleContext): boolean {
        const field = context.getField(this.fieldDefinition);
        if (!field) {
            return false;
        }

        switch (this.operator) {
            case ComparisonOperator.equals:
                return this.toComparable(field.getValue()) === this.toComparable(this.value);
            case ComparisonOperator.notEquals:
                return this.toComparable(field.getValue()) !== this.toComparable(this.value);
            case ComparisonOperator.isEmpty:
                return field.getIsEmpty();
            case ComparisonOperator.isNotEmpty:
                return !field.getIsEmpty();
            case ComparisonOperator.in:
                return this.isListed(field.getValue());
            case ComparisonOperator.notIn:
                return !this.isListed(field.getValue());
            default:
                return false;
        }
    }

    /** Whether the field's value, unwrapped, is one of the listed codes. */
    private isListed(value: TValueType): boolean {
        const comparable = this.toComparable(value);
        return Array.isArray(this.value) && this.value.some(code => code === comparable);
    }

    /** Unwraps an option field's value/description pair to the underlying value that comparisons are made against. */
    private toComparable(value?: ConditionValue): ConditionValue | undefined {
        return this.isOptionValue(value) ? value.value : value;
    }

    private isOptionValue(value?: ConditionValue): value is IOptionValue {
        return typeof value === "object" && value !== null && !Array.isArray(value) && "value" in value;
    }
}
