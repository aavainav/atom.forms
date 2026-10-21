import { FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { PageDefinition } from "../../models/page-definition";
import { IPageLink } from "../../models/page-link";
import { IRule, Rule } from "../rule";
import { IRuleContext } from "../rule-context";
import { IRuleIssue, RuleIssueSeverity } from "../rule-issue";
import { RegisterRule } from "../rule-registry";

/** What a page's link must be: pointing at a page that exists, or the only one pointing at it. */
export type LinkRequirement = "linked" | "unique";

/** Defines a validation rule that checks a page's link. */
export interface ILinkedPageRule extends IRule {
    /** The field the issue is reported against: a box the officer can see, since the reference itself is hidden. */
    readonly anchorFieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    /** The link checked, from its `from` side. */
    readonly link: IPageLink;
    /** What the link must be. */
    readonly requirement: LinkRequirement;
}

/** Checks a page's link from its `from` side: that it points at a page that exists, or that no other page points at the same one. */
@RegisterRule(LinkedPageRule.ruleName)
export class LinkedPageRule extends Rule implements ILinkedPageRule {
    static readonly defaultMessage = "This page is not linked.";
    /** The name it registers under, written out so it survives minification. */
    static readonly ruleName = "linked-page-rule";

    readonly anchorFieldDefinition: FieldDefinition<FieldModel<TValueType>>;
    readonly link: IPageLink;
    readonly requirement: LinkRequirement;

    constructor(link: IPageLink, requirement: LinkRequirement, anchorFieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity) {
        super(LinkedPageRule.ruleName, message ?? LinkedPageRule.defaultMessage, severity);

        this.anchorFieldDefinition = anchorFieldDefinition;
        this.link = link;
        this.requirement = requirement;
    }

    /** Creates a rule requiring the page to point at a page that exists. */
    public static linked(link: IPageLink, anchorFieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): LinkedPageRule {
        return new LinkedPageRule(link, "linked", anchorFieldDefinition, message, severity);
    }

    /** Creates a rule requiring no other page to point at the same one, for a link that is one to one. */
    public static unique(link: IPageLink, anchorFieldDefinition: FieldDefinition<FieldModel<TValueType>>, message?: string, severity?: RuleIssueSeverity): LinkedPageRule {
        return new LinkedPageRule(link, "unique", anchorFieldDefinition, message, severity);
    }

    public getHintFields(): Array<AnyFieldDefinition> {
        return [this.anchorFieldDefinition];
    }

    public getPageDefinition(): PageDefinition {
        return this.link.from.getPageDefinition();
    }

    protected evaluate(context: IRuleContext): Array<IRuleIssue> {
        const anchor = context.getField(this.anchorFieldDefinition);
        if (!anchor || !this.isBroken(context)) {
            return [];
        }

        return [{ field: anchor, message: this.message, section: this.anchorFieldDefinition.getSectionDefinition(), severity: this.severity }];
    }

    /** Whether the page points at nothing, or, for a unique link, at a page another also points at. */
    private isBroken({ form, page }: IRuleContext): boolean {
        const linked = form.getLinkedPages(this.link, page);

        return this.requirement === "linked"
            ? linked.length === 0
            : linked.some(target => form.getLinkedPages(this.link, target).length > 1);
    }
}
