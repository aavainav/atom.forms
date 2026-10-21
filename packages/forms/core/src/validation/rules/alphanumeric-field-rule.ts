import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { IPatternFieldRule, PatternFieldRule } from "./pattern-field-rule";
import { RegisterRule } from "../rule-registry";
import { RuleIssueSeverity } from "../rule-issue";

/** Defines a validation rule that restricts a field's value to letters and numbers. */
export interface IAlphanumericFieldRule extends IPatternFieldRule {
}

/** Represents a validation rule that restricts a field's value to letters and numbers. */
@RegisterRule(AlphanumericFieldRule.ruleName)
export class AlphanumericFieldRule extends PatternFieldRule implements IAlphanumericFieldRule {
    static readonly defaultMessage = "This field may only contain letters and numbers.";
    static readonly pattern = /^[A-Za-z0-9]*$/;
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "alphanumeric-field-rule";

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity) {
        super(fieldDefinition, AlphanumericFieldRule.pattern, message ?? AlphanumericFieldRule.defaultMessage, severity);
    }

    protected getDefaultHint(): string {
        return "Letters and numbers only";
    }
}
