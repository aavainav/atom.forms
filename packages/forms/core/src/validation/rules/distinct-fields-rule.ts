import { FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { PageDefinition } from "../../models/page-definition";
import { IRule, Rule } from "../rule";
import { IRuleContext } from "../rule-context";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";
import { RegisterRule } from "../rule-registry";

/** Defines a validation rule that requires a set of boxes to hold different values. */
export interface IDistinctFieldsRule extends IRule {
    /** The definitions of the boxes, in the order they are read; a later box repeating an earlier one is the one reported. */
    readonly fieldDefinitions: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>;
}

/** The value two boxes are compared by: an option's code rather than its pair. */
function toComparable(value: TValueType): TValueType {
    return typeof value === "object" && value !== null && !Array.isArray(value) && "value" in value ? value.value : value;
}

/** Requires a set of boxes on one page to hold different values, reporting each that repeats an earlier one; blank boxes are ignored. */
@RegisterRule(DistinctFieldsRule.ruleName)
export class DistinctFieldsRule extends Rule implements IDistinctFieldsRule {
    static readonly defaultMessage = "This value has already been entered.";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "distinct-fields-rule";

    readonly fieldDefinitions: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>;

    constructor(fieldDefinitions: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>, message?: string, severity?: RuleIssueSeverity) {
        super(DistinctFieldsRule.ruleName, message ?? DistinctFieldsRule.defaultMessage, severity);

        if (fieldDefinitions.length < 2) {
            throw new Error("A distinct fields rule requires at least two field definitions.");
        }

        this.fieldDefinitions = fieldDefinitions;
    }

    public getHintFields(): Array<AnyFieldDefinition> {
        return [...this.fieldDefinitions];
    }

    public getPageDefinition(): PageDefinition {
        return this.fieldDefinitions[0].getPageDefinition();
    }

    /** The set is shared only when every box in it is, since one per-page box makes the set differ per page. */
    public isShared(): boolean {
        return this.fieldDefinitions.every(fieldDefinition => fieldDefinition.getSectionDefinition().isShared);
    }

    protected evaluate(context: IRuleContext): Array<IRuleIssue> {
        const seen = new Set<TValueType>();
        const issues: Array<IRuleIssue> = [];

        for (const fieldDefinition of this.fieldDefinitions) {
            const field = context.getField(fieldDefinition);
            if (!field || field.getIsEmpty()) {
                continue;
            }

            const value = toComparable(field.getValue());

            if (seen.has(value)) {
                issues.push({ field, message: this.message, section: fieldDefinition.getSectionDefinition(), severity: this.severity });
            }

            seen.add(value);
        }

        return issues;
    }
}
