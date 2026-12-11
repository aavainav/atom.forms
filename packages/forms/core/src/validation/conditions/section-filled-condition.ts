import { Condition } from "../condition";
import { IRuleContext } from "../rule-context";
import { FieldModel, TValueType } from "../../models/field";
import { AnyFieldDefinition, FieldDefinition } from "../../models/field-definition";
import { AnySectionDefinition } from "../../models/section-definition";

/** Satisfied when the section or row being checked holds any answer, apart from the fields the form numbers and any named -- so an empty row's rules stay quiet. */
export class SectionFilledCondition extends Condition {
    readonly except: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>>;
    readonly sectionDefinition: AnySectionDefinition;

    constructor(sectionDefinition: AnySectionDefinition, except: ReadonlyArray<FieldDefinition<FieldModel<TValueType>>> = []) {
        super(SectionFilledCondition.name);

        this.except = except;
        this.sectionDefinition = sectionDefinition;
    }

    /** The fields it counts: the section's, apart from those numbered and those named. */
    public getFields(): ReadonlyArray<AnyFieldDefinition> {
        return this.sectionDefinition.children
            .filter((child): child is FieldDefinition<FieldModel<TValueType>> => child instanceof FieldDefinition && !child.numberedBy && !this.except.includes(child));
    }

    public isSatisfied(context: IRuleContext): boolean {
        return this.getFields().some(child => !(context.getField(child)?.getIsEmpty() ?? true));
    }
}
