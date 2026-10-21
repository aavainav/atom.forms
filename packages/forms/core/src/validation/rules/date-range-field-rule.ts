import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { FieldRule, IFieldRule } from "../field-rule";
import { RegisterRule } from "../rule-registry";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";
import { formatUsDate, parseFormDate } from "../../utils/date-time-format";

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

    /** Its bounds in a few words, such as "Not before 01/01/1900, not in the future". */
    protected getDefaultHint(): string | undefined {
        const parts = [
            this.range.minimum && `not before ${DateRangeFieldRule.formatBound(this.range.minimum)}`,
            this.range.maximum && `not after ${DateRangeFieldRule.formatBound(this.range.maximum)}`,
            this.range.notInFuture && "not in the future",
            this.range.inFuture && "after today"
        ].filter(part => typeof part === "string");

        const text = parts.join(", ");
        return text ? text.charAt(0).toUpperCase() + text.slice(1) : undefined;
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

    /** Writes a bound as MM/DD/YYYY by its UTC day, the day parsed values are compared at. */
    private static formatBound(date: Date): string {
        return formatUsDate(new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    }

    /** Returns the day validation is running on, at UTC midnight, so it compares against parsed values. */
    private static getToday(): Date {
        const now = new Date();
        return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    }
}
