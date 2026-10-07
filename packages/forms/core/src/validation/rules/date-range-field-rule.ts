import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { FieldRule, IFieldRule } from "../field-rule";
import { RegisterRule } from "../rule-registry";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";
import { parseFormDate } from "../../utils/date-time-format";

/** Defines the bounds a date field's value must fall within. */
export interface IDateRange {
    /** The earliest date the field may hold. */
    readonly minimum?: Date;
    /** The latest date the field may hold. */
    readonly maximum?: Date;
    /** Whether the field may not hold a date later than the day validation runs. */
    readonly notInFuture?: boolean;
    /** Whether the field must hold a date later than the day validation runs; today itself is refused. */
    readonly inFuture?: boolean;
}

/** Defines a validation rule that enforces a range of allowed dates on a field's value. */
export interface IDateRangeFieldRule extends IFieldRule {
    /** The bounds the field's value must fall within. */
    readonly range: IDateRange;
}

/** Represents a validation rule that enforces a range of allowed dates on a field's value. */
@RegisterRule(DateRangeFieldRule.ruleName)
export class DateRangeFieldRule extends FieldRule implements IDateRangeFieldRule {
    static readonly defaultMessage = "This field is not within the allowed range of dates.";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "date-range-field-rule";

    readonly range: IDateRange;

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, range: IDateRange, message?: string, severity?: RuleIssueSeverity) {
        super(DateRangeFieldRule.ruleName, fieldDefinition, message ?? DateRangeFieldRule.defaultMessage, severity);

        this.range = range;
    }

    /** Creates a rule that rejects a date later than the day validation runs. */
    public static notInFuture(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): DateRangeFieldRule {
        return new DateRangeFieldRule(fieldDefinition, { notInFuture: true }, message, severity);
    }

    /** Creates a rule that rejects any date that is not later than the day validation runs. */
    public static inFuture(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): DateRangeFieldRule {
        return new DateRangeFieldRule(fieldDefinition, { inFuture: true }, message, severity);
    }

    /** Creates a rule that rejects a date earlier than the given minimum. */
    public static notBefore(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, minimum: Date, message?: string, severity?: RuleIssueSeverity): DateRangeFieldRule {
        return new DateRangeFieldRule(fieldDefinition, { minimum }, message, severity);
    }

    protected validateField(field: FieldModel<TValueType>): Array<Omit<IRuleIssue, "section">> {
        // an empty value is the required rule's concern, and an unparseable one the format rule's.
        if (field.getIsEmpty()) {
            return [];
        }

        const value = parseFormDate(String(field.getValue()));
        if (!value) {
            return [];
        }

        if (this.getIsOutOfRange(value)) {
            return [{ field: field, message: this.message, severity: this.severity }];
        }

        return [];
    }

    private getIsOutOfRange(value: Date): boolean {
        if (this.range.minimum && value.getTime() < this.range.minimum.getTime()) {
            return true;
        }

        if (this.range.maximum && value.getTime() > this.range.maximum.getTime()) {
            return true;
        }

        const today = DateRangeFieldRule.getToday().getTime();

        if (this.range.notInFuture === true && value.getTime() > today) {
            return true;
        }

        return this.range.inFuture === true && value.getTime() <= today;
    }

    /** Returns the day validation is running on, at UTC midnight, so it compares against parsed values. */
    private static getToday(): Date {
        const now = new Date();
        return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    }
}
