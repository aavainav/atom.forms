import { Condition } from "../condition";
import { ComparisonOperator, FieldValueCondition } from "../conditions/field-value-condition";
import { FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { PageDefinition } from "../../models/page-definition";
import { IRule, Rule } from "../rule";
import { IRuleContext } from "../rule-context";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";
import { RegisterRule } from "../rule-registry";

/** Defines a validation rule that requires its field to meet a condition. */
export interface IFieldConditionRule extends IRule {
    /** The definition of the field the rule reports against. */
    readonly fieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    /** What the field must meet; it may read other fields too. */
    readonly requirement: Condition;
}

/** Requires its field to meet a condition, reporting against the field when it does not; a blank field is the required rule's concern. */
@RegisterRule(FieldConditionRule.ruleName)
export class FieldConditionRule extends Rule implements IFieldConditionRule {
    static readonly defaultMessage = "This value is not allowed here.";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "field-condition-rule";

    readonly fieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    readonly requirement: Condition;

    constructor(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, requirement: Condition, message?: string, severity?: RuleIssueSeverity) {
        super(FieldConditionRule.ruleName, message ?? FieldConditionRule.defaultMessage, severity);

        this.fieldDefinition = fieldDefinition;
        this.requirement = requirement;
    }

    /** Creates a rule that requires the field to be left blank. */
    public static blank(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): FieldConditionRule {
        return new FieldConditionRule(fieldDefinition, new FieldValueCondition(fieldDefinition, ComparisonOperator.isEmpty), message, severity);
    }

    /** Creates a rule that requires the field to hold none of the codes. */
    public static noneOf(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, codes: ReadonlyArray<string | number>, message?: string, severity?: RuleIssueSeverity): FieldConditionRule {
        return new FieldConditionRule(fieldDefinition, new FieldValueCondition(fieldDefinition, ComparisonOperator.notIn, codes), message, severity);
    }

    /** Creates a rule that requires the field to hold one of the codes. */
    public static oneOf(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, codes: ReadonlyArray<string | number>, message?: string, severity?: RuleIssueSeverity): FieldConditionRule {
        return new FieldConditionRule(fieldDefinition, new FieldValueCondition(fieldDefinition, ComparisonOperator.in, codes), message, severity);
    }

    public getHintFields(): Array<AnyFieldDefinition> {
        return [this.fieldDefinition];
    }

    public getPageDefinition(): PageDefinition {
        return this.fieldDefinition.getPageDefinition();
    }


    public isShared(): boolean {
        return this.fieldDefinition.getSectionDefinition().isShared;
    }

    protected evaluate(context: IRuleContext): Array<IRuleIssue> {
        const field = context.getField(this.fieldDefinition);

        // a blank field meets "left blank" already, and any other requirement is the required rule's concern
        if (!field || field.getIsEmpty() || this.requirement.isSatisfied(context)) {
            return [];
        }

        return [{ field, message: this.message, section: this.fieldDefinition.getSectionDefinition(), severity: this.severity }];
    }
}
