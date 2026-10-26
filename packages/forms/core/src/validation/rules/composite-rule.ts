import { FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { IRuleContext } from "../rule-context";
import { PageDefinition } from "../../models/page-definition";
import { IRule, IRuleHint, Rule } from "../rule";
import { LogicalOperator } from "../logical-operator";
import { RegisterRule } from "../rule-registry";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";

/** Defines a validation rule that combines other rules under a logical operator. */
export interface ICompositeRule extends IRule {
    /** The operator used to combine the child rules. */
    readonly operator: LogicalOperator;
    /** The rules combined by this rule. */
    readonly rules: ReadonlyArray<Rule>;

    /** Gets the rules combined by this rule. */
    getRules(): Array<Rule>;
}

/** Builds the rules a group holds for a field. */
export type BuildRules = (fieldDefinition: FieldDefinition<FieldModel<TValueType>>) => Array<Rule>;

/** Groups rules under `and` (every issue) or `or` (none once one passes, else theirs or the group's message). */
@RegisterRule(CompositeRule.ruleName)
export class CompositeRule extends Rule implements ICompositeRule {
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "composite-rule";

    readonly operator: LogicalOperator;
    readonly rules: ReadonlyArray<Rule>;

    private readonly hasOwnMessage: boolean;

    constructor(operator: LogicalOperator, rules: ReadonlyArray<Rule>, message?: string, severity?: RuleIssueSeverity) {
        super(CompositeRule.ruleName, message, severity);

        if (rules.length === 0) {
            throw new Error("A composite rule requires at least one rule.");
        }

        this.operator = operator;
        this.rules = rules;
        this.hasOwnMessage = message !== undefined;
    }

    /** The boxes its rules report against, each once. */
    public getHintFields(): Array<AnyFieldDefinition> {
        return [...new Set(this.rules.flatMap(rule => rule.getHintFields()))];
    }

    public getPageDefinition(): PageDefinition {
        return this.rules[0].getPageDefinition();
    }

    public getRules(): Array<Rule> {
        return [...this.rules];
    }

    /** A group is shared only when every rule in it is, since one rule reading a per-page field makes the group's answer differ per page. */
    public isShared(): boolean {
        return this.rules.every(rule => rule.isShared());
    }

    /** Creates a group in which every rule built for the given field must pass. */
    public static and(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, build: BuildRules): CompositeRule {
        return new CompositeRule(LogicalOperator.and, build(fieldDefinition));
    }

    /** Creates a group in which every one of the given rules must pass. */
    public static all(...rules: Array<Rule>): CompositeRule {
        return new CompositeRule(LogicalOperator.and, rules);
    }

    /** Creates a group in which at least one of the given rules must pass. */
    public static any(...rules: Array<Rule>): CompositeRule {
        return new CompositeRule(LogicalOperator.or, rules);
    }

    /** Creates a group in which at least one of the rules built for the given field must pass. */
    public static or(fieldDefinition: FieldDefinition<FieldModel<TValueType>>, build: BuildRules, message?: string, severity?: RuleIssueSeverity): CompositeRule {
        return new CompositeRule(LogicalOperator.or, build(fieldDefinition), message, severity);
    }

    /** A written hint goes under every box its rules report against; otherwise the group gives its rules' hints. */
    protected findHints(): Array<IRuleHint> {
        return this.hint === undefined ? this.rules.flatMap(rule => rule.getHints()) : super.findHints();
    }

    protected evaluate(context: IRuleContext): Array<IRuleIssue> {
        return this.operator === LogicalOperator.and ? this.evaluateAll(context) : this.evaluateAny(context);
    }

    /** Runs every rule in the group, reporting each issue so nothing is hidden behind an earlier failure. */
    private evaluateAll(context: IRuleContext): Array<IRuleIssue> {
        return this.rules.flatMap(rule => rule.validate(context));
    }

    /** Runs the rules in the group until one of them passes, reporting their issues only when they all fail. */
    private evaluateAny(context: IRuleContext): Array<IRuleIssue> {
        const issues: Array<IRuleIssue> = [];

        for (const rule of this.rules) {
            const result = rule.validate(context);
            if (result.length === 0) {
                return [];
            }

            issues.push(...result);
        }

        return this.hasOwnMessage ? this.replaceMessages(issues) : issues;
    }

    /** Reports the group's own message once per offending field, in place of the individual rules' messages. */
    private replaceMessages(issues: Array<IRuleIssue>): Array<IRuleIssue> {
        const fields = new Set(issues.map(issue => issue.field));

        return [...fields].map(field => ({
            field,
            section: issues.find(issue => issue.field === field)!.section,
            message: this.message,
            severity: this.severity
        }));
    }
}
