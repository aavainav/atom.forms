import { Condition } from "./condition";
import { IRuleContext } from "./rule-context";
import { AnyFieldDefinition, FieldDefinition } from "../models/field-definition";
import { IPageLink } from "../models/page-link";
import { PageDefinition } from "../models/page-definition";
import { SectionCollectionDefinition } from "../models/section-collection-definition";
import { IRuleIssue, RuleIssueSeverity } from "./rule-issue";
import { withChanges } from "../utils/clone";

/** A hint a rule gives: the box it goes under, what the rule asks of it, and the conditions it shows under. */
export interface IRuleHint {
    /** The conditions that must all hold for the hint to show; none for one always shown. */
    readonly conditions: ReadonlyArray<Condition>;
    /** The box the hint goes under. */
    readonly field: AnyFieldDefinition;
    /** What the rule asks of the box, such as "Up to 20 characters". */
    readonly text: string;
}

/** A rule's settings kept together in one object, such as a date range's bounds. */
type RuleSettings = { readonly [setting: string]: Date | boolean | number | string | undefined };

/** What a rule keeps as a member: the fields it reads, the rules it combines, a page link, a condition, or a setting -- plain, a pattern, or several in one object. */
type RuleMember = AnyFieldDefinition | Rule | Condition | IPageLink | RegExp | RuleSettings | ReadonlyArray<RuleMember> | string | number | boolean | undefined;

/** Defines a validation rule that can be used to validate a form. */
export interface IRule {
    /** The condition that gates whether this rule applies, if any. */
    readonly condition?: Condition;
    /** A hint written for the rule, in place of its kind's own. */
    readonly hint?: string;
    /** The name of the rule. */
    readonly name: string;
    /** The message reported when the rule is broken. */
    readonly message: string;
    /** The severity reported when the rule is broken. */
    readonly severity: RuleIssueSeverity;

    /** The boxes the rule reports against, where its hints go. */
    getHintFields(): Array<AnyFieldDefinition>;
    /** The rule's hints, each with the conditions it shows under: the rule's own, and those of any rule it groups. */
    getHints(): Array<IRuleHint>;
    /** Returns the page definition whose page instances this rule is evaluated against. */
    getPageDefinition(): PageDefinition;
    /** The section collection whose rows this rule checks one at a time; none for a rule outside one. */
    getSectionCollection(): SectionCollectionDefinition | undefined;
    /** Returns whether every field this rule reads belongs to a shared section, and so is evaluated once for the form rather than once per page. */
    isShared(): boolean;
    /** Validates the given context, returning any resulting issues. */
    validate(context: IRuleContext): Array<IRuleIssue>;
    /** Returns a new rule that only applies when the given condition is satisfied. */
    when(condition: Condition): this;
    /** Returns a new rule giving the hint given, in place of its kind's own. */
    withHint(hint: string): this;
}

/** Abstract validation rule. A rule resolves the fields it needs from the context it's handed, so it's free to read one field, several, or combine other rules. */
export abstract class Rule implements IRule {
    static readonly defaultMessage: string;

    readonly condition?: Condition;
    readonly hint?: string;
    readonly name: string;
    readonly message: string;
    readonly severity: RuleIssueSeverity;

    constructor(name: string, message?: string, severity?: RuleIssueSeverity) {
        this.name = name;
        // TODO: "The field is invalid" doesn't sound like a good default message.
        this.message = message ?? "The field is invalid";
        this.severity = severity ?? RuleIssueSeverity.error;
    }

    public getHintFields(): Array<AnyFieldDefinition> {
        return [];
    }

    public getHints(): Array<IRuleHint> {
        const condition = this.condition;
        const hints = this.findHints();

        return condition ? hints.map(hint => ({ ...hint, conditions: [condition, ...hint.conditions] })) : hints;
    }

    /** The section collection whose rows this rule is checked on: the one the fields it holds sit in, or none when none of them do. */
    public getSectionCollection(): SectionCollectionDefinition | undefined {
        const collections = new Set(this.getFieldDefinitions()
            .map(fieldDefinition => fieldDefinition.getSectionDefinition())
            .filter(section => section instanceof SectionCollectionDefinition));

        // a row of one collection has no row of another to pair with
        if (collections.size > 1) {
            throw new Error(`The ${this.name} rule reads the rows of ${[...collections].map(collection => collection.name).join(" and ")}, which cannot be checked row by row together.`);
        }

        return [...collections][0];
    }

    /** Whether the rule reads only shared sections, so it is evaluated against the first page alone. */
    public isShared(): boolean {
        return false;
    }

    public validate(context: IRuleContext): Array<IRuleIssue> {
        if (this.condition && !this.condition.isSatisfied(context)) {
            return [];
        }

        // the row a rule was checked on is said here, so no rule can leave it out
        const issues = this.evaluate(context);
        return context.sectionOrdinal === undefined ? issues : issues.map(issue => ({ ...issue, sectionOrdinal: context.sectionOrdinal }));
    }

    public when(condition: Condition): this {
        return withChanges(this, { condition });
    }

    public withHint(hint: string): this {
        return withChanges(this, { hint });
    }

    abstract getPageDefinition(): PageDefinition;

    /** Evaluates the rule against the given context, once any gating condition has been satisfied. */
    protected abstract evaluate(context: IRuleContext): Array<IRuleIssue>;

    /** The written hint, or the kind's, under each box the rule reports against; before the rule's own condition is added. */
    protected findHints(): Array<IRuleHint> {
        const text = this.hint ?? this.getDefaultHint();
        return text === undefined ? [] : this.getHintFields().map(field => ({ conditions: [], field, text }));
    }

    /** What the rule's kind asks, in a few words; none for one that doesn't describe itself well, such as a pattern. */
    protected getDefaultHint(): string | undefined {
        return undefined;
    }

    /** The fields this rule holds, found on itself. Its gating condition is not counted, since that reads whatever row the rule is on. */
    private getFieldDefinitions(): Array<AnyFieldDefinition> {
        return Object.entries(this)
            .filter(([key]) => key !== "condition")
            .flatMap(([, member]) => this.findFieldDefinitions(member));
    }

    /** The field definitions a member holds: itself, a rule's, each in a list, or a page link's two. Anything else holds none -- a condition is the gate's, or a requirement on a field the rule already holds. */
    private findFieldDefinitions(member: RuleMember): Array<AnyFieldDefinition> {
        if (member instanceof FieldDefinition) {
            return [member];
        }
        if (member instanceof Rule) {
            return member.getFieldDefinitions();
        }
        if (Array.isArray(member)) {
            return member.flatMap(item => this.findFieldDefinitions(item));
        }

        return this.isPageLink(member) ? [member.from, member.to] : [];
    }

    /** Whether a member is a page link: an object whose `from` is a field definition. */
    private isPageLink(member: RuleMember): member is IPageLink {
        return typeof member === "object" && member !== null && "from" in member && member.from instanceof FieldDefinition;
    }
}
