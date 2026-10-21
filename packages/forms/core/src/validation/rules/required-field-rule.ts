import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { FieldRule, IFieldRule } from "../field-rule";
import { RegisterRule } from "../rule-registry";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";

/** Defines a validation rule that ensures a field is not empty. */
export interface IRequiredFieldRule extends IFieldRule {
}

/** Represents a validation rule that ensures a field is not empty. */
@RegisterRule(RequiredFieldRule.ruleName)
export class RequiredFieldRule extends FieldRule implements IRequiredFieldRule  {
    static readonly defaultMessage = "This field is required.";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "required-field-rule";

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity) {
        super(RequiredFieldRule.ruleName, fieldDefinition, message ?? RequiredFieldRule.defaultMessage, severity);
    }

    protected getDefaultHint(): string {
        return "Required";
    }

    protected validateField(field: FieldModel<TValueType>): Array<Omit<IRuleIssue, "section">> {
        if (field.getIsEmpty()) {
            return [{ field: field, message: this.message, severity: this.severity }];
        }

        return [];
    }
}
