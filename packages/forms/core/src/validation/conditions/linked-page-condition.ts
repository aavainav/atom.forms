import { AnyFieldDefinition } from "../../models/field-definition";
import { IPageLink } from "../../models/page-link";
import { Condition, ICondition } from "../condition";
import { IRuleContext, RuleContext } from "../rule-context";

/** Defines a condition read on the page linked to the rule's own page. */
export interface ILinkedPageCondition extends ICondition {
    /** What must hold on the linked page. */
    readonly condition: Condition;
    /** The link followed, from either side. */
    readonly link: IPageLink;
}

/** Satisfied when its condition holds on a page linked to the rule's own -- a person's unit, or a unit's person -- and never for a page linked to none. */
export class LinkedPageCondition extends Condition implements ILinkedPageCondition {
    readonly condition: Condition;
    readonly link: IPageLink;

    constructor(link: IPageLink, condition: Condition) {
        super(LinkedPageCondition.name);

        this.condition = condition;
        this.link = link;
    }

    /** The fields read on the linked page. */
    public getFields(): ReadonlyArray<AnyFieldDefinition> {
        return this.condition.getFields();
    }

    public isSatisfied(context: IRuleContext): boolean {
        // read in a context bound to the linked page, so its fields are that page's and not the first of its kind
        return context.form.getLinkedPages(this.link, context.page).some(page => this.condition.isSatisfied(new RuleContext(context.form, page)));
    }
}
