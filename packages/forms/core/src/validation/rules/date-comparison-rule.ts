import { FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { PageDefinition } from "../../models/page-definition";
import { IRule, Rule } from "../rule";
import { IRuleContext } from "../rule-context";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";
import { RegisterRule } from "../rule-registry";
import { parseFormDate } from "../../utils/date-time-format";

/** How a date must stand to the other: no later than it, or no earlier. */
export type DateComparison = "notAfter" | "notBefore";

/** Defines a validation rule that requires a date field to stand a certain way to another date field. */
export interface IDateComparisonRule extends IRule {
    /** How the field's date must stand to the other's. */
    readonly comparison: DateComparison;
    /** The definition of the field the rule reports against. */
    readonly fieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    /** The definition of the field it is compared with, which may be on another page. */
    readonly otherFieldDefinition: FieldDefinition<FieldModel<TValueType>>;
}

/** Requires a date to be no later, or no earlier, than another date; either one blank or unparseable is the other rules' concern. */
@RegisterRule(DateComparisonRule.ruleName)
export class DateComparisonRule extends Rule implements IDateComparisonRule {
    static readonly defaultMessage = "This date is out of order with another on the form.";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "date-comparison-rule";

    readonly comparison: DateComparison;
    readonly fieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    readonly otherFieldDefinition: FieldDefinition<FieldModel<TValueType>>;

    constructor(
        fieldDefinition: FieldDefinition<FieldModel<TValueType>>,
        comparison: DateComparison,
        otherFieldDefinition: FieldDefinition<FieldModel<TValueType>>,
        message?: string,
        severity?: RuleIssueSeverity) {
        super(DateComparisonRule.ruleName, message ?? DateComparisonRule.defaultMessage, severity);

        this.comparison = comparison;
        this.fieldDefinition = fieldDefinition;
        this.otherFieldDefinition = otherFieldDefinition;
    }

    /** Creates a rule that rejects a date later than the other. */
    public static notAfter(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, otherFieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): DateComparisonRule {
        return new DateComparisonRule(fieldDefinition, "notAfter", otherFieldDefinition, message, severity);
    }

    /** Creates a rule that rejects a date earlier than the other. */
    public static notBefore(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, otherFieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): DateComparisonRule {
        return new DateComparisonRule(fieldDefinition, "notBefore", otherFieldDefinition, message, severity);
    }

    public getHintFields(): Array<AnyFieldDefinition> {
        return [this.fieldDefinition];
    }

    public getPageDefinition(): PageDefinition {
        return this.fieldDefinition.getPageDefinition();
    }

    /** Shared only when both fields are, since a per-page one makes the comparison differ per page. */
    public isShared(): boolean {
        return this.fieldDefinition.getSectionDefinition().isShared && this.otherFieldDefinition.getSectionDefinition().isShared;
    }

    protected getDefaultHint(): string {
        return `${this.comparison === "notAfter" ? "Not after" : "Not before"} ${this.otherFieldDefinition.label}`;
    }

    protected evaluate(context: IRuleContext): Array<IRuleIssue> {
        const field = context.getField(this.fieldDefinition);
        const date = field && !field.getIsEmpty() ? parseFormDate(String(field.getValue())) : undefined;

        const other = context.getField(this.otherFieldDefinition);
        const otherDate = other && !other.getIsEmpty() ? parseFormDate(String(other.getValue())) : undefined;

        if (!field || !date || !otherDate) {
            return [];
        }

        const isOutOfOrder = this.comparison === "notAfter" ? date.getTime() > otherDate.getTime() : date.getTime() < otherDate.getTime();

        return isOutOfOrder
            ? [{ field, message: this.message, section: this.fieldDefinition.getSectionDefinition(), severity: this.severity }]
            : [];
    }
}
