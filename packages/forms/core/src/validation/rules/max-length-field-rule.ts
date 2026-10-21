import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { FieldRule, IFieldRule } from "../field-rule";
import { RegisterRule } from "../rule-registry";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";

/** Defines a validation rule that enforces a minimum and maximum length constraint on a field's value. */
export interface IMaxLengthFieldRule extends IFieldRule {
    /** The minimum allowed length of the field's value. */
    readonly minimumLength: number;
    /** The maximum allowed length of the field's value. */
    readonly maximumLength: number;
}

/** Represents a validation rule that enforces a minimum and maximum length constraint on a field's value. */
@RegisterRule(MaxLengthFieldRule.ruleName)
export class MaxLengthFieldRule extends FieldRule implements IMaxLengthFieldRule  {
    static readonly defaultMessage = "This field exceeds the maximum length of {maxLength} char(s).";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "max-length-field-rule";
    readonly minimumLength: number;
    readonly maximumLength: number;

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, minimumLength: number, maximumLength: number, message?: string, severity?: RuleIssueSeverity) {
        super(MaxLengthFieldRule.ruleName, fieldDefinition, message ?? MaxLengthFieldRule.defaultMessage, severity);

        this.minimumLength = minimumLength;
        this.maximumLength = maximumLength;
    }

    protected getDefaultHint(): string {
        return this.minimumLength > 0 ? `${this.minimumLength} to ${this.maximumLength} characters` : `Up to ${this.maximumLength} characters`;
    }

    protected validateField(field: FieldModel<TValueType>): Array<Omit<IRuleIssue, "section">> {
        // an empty value is the required rule's concern
        if (field.getIsEmpty()) {
            return [];
        }

        const valueLength = String(field.getValue()).length;

        if (valueLength < this.minimumLength || valueLength > this.maximumLength) {
            return [{ field: field, message: this.message.replace("{maxLength}", this.maximumLength.toString()), severity: this.severity }];
        }

        return [];
    }
}
