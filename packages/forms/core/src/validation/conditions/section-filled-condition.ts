import { Condition } from "../condition";
import { IRuleContext } from "../rule-context";
import { FieldModel, TValueType } from "../../models/field";
import { FieldDefinition } from "../../models/field-definition";
import { SectionCollectionDefinition } from "../../models/section-collection-definition";
import { SectionDefinition } from "../../models/section-definition";

/** Satisfied when the section or row being checked holds any answer, apart from the fields the form numbers and any named -- so an empty row's rules stay quiet. */
export class SectionFilledCondition extends Condition {
    readonly except: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>;
    readonly sectionDefinition: SectionDefinition | SectionCollectionDefinition;

    constructor(sectionDefinition: SectionDefinition | SectionCollectionDefinition, except: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>> = []) {
        super(SectionFilledCondition.name);

        this.except = except;
        this.sectionDefinition = sectionDefinition;
    }

    public isSatisfied(context: IRuleContext): boolean {
        return this.sectionDefinition.children
            .filter((child): child is FieldDefinition<FieldModel<TValueType>> => child instanceof FieldDefinition && !child.isAutoNumbered && !this.except.includes(child))
            .some(child => !(context.getField(child)?.getIsEmpty() ?? true));
    }
}
