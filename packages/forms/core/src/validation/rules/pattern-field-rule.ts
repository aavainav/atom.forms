import type { FieldModel, TValueType } from "../../models/field";
import type { FieldDefinition } from "../../models/field-definition";
import { FieldRule, IFieldRule } from "../field-rule";
import { RegisterRule } from "../rule-registry";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";

/** Defines a validation rule that enforces a regular expression against a field's value. */
export interface IPatternFieldRule extends IFieldRule {
    /** The pattern the field's value must match. */
    readonly pattern: RegExp;
}

/** Represents a validation rule that enforces a regular expression against a field's value. */
@RegisterRule(PatternFieldRule.ruleName)
export class PatternFieldRule extends FieldRule implements IPatternFieldRule {
    // annotated rather than inferred, so a derived rule can declare a default message of its own.
    static readonly defaultMessage: string = "This field is not in the expected format.";
    /** The name it registers under, written out so it survives minification; a subclass declares its own. */
    static readonly ruleName: string = "pattern-field-rule";

    readonly pattern: RegExp;

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, pattern: RegExp, message?: string, severity?: RuleIssueSeverity) {
        super(new.target.ruleName, fieldDefinition, message ?? PatternFieldRule.defaultMessage, severity);

        // a global pattern carries `lastIndex` between calls, and a rule is reused across every instance of its field.
        this.pattern = pattern.global ? new RegExp(pattern.source, pattern.flags.replace("g", "")) : pattern;
    }

    protected validateField(field: FieldModel<TValueType>): Array<Omit<IRuleIssue, "section">> {
        // an empty value is the required rule's concern, not the pattern's.
        if (field.getIsEmpty()) {
            return [];
        }

        if (!this.pattern.test(String(field.getValue()))) {
            return [{ field: field, message: this.message, severity: this.severity }];
        }

        return [];
    }
}
