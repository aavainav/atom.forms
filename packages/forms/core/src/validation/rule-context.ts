import type { FieldModel, TValueType } from "../models/field";
import type { FieldDefinition } from "../models/field-definition";
import type { FormModel } from "../models/form";
import type { PageDefinition } from "../models/page-definition";
import type { PageModel } from "../models/page";
import type { SectionModel } from "../models/section";
import { SectionCollection } from "../models/section-collection";
import { SectionCollectionDefinition } from "../models/section-collection-definition";

/** The scope a rule is validated against, bound to one page instance. */
export interface IRuleContext {
    /** The form being validated. */
    readonly form: FormModel<any>;
    /** The page instance the rule is being validated against. */
    readonly page: PageModel;
    /** The row of a section collection the rule is checking, counting from zero; undefined outside a row. */
    readonly sectionOrdinal?: number;

    /** Gets the field for the specified definition, or undefined when no field could be resolved. */
    getField<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): TField | undefined;
}

/** Represents the form and page scope a rule is validated against. */
export class RuleContext implements IRuleContext {
    public readonly form: FormModel<any>;
    public readonly page: PageModel;
    public readonly sectionOrdinal?: number;

    constructor(form: FormModel<any>, page: PageModel, sectionOrdinal?: number) {
        this.form = form;
        this.page = page;
        this.sectionOrdinal = sectionOrdinal;
    }

    public getField<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): TField | undefined {
        const sectionDefinition = fieldDefinition.getSectionDefinition();

        if (this.page.getDefinition<PageDefinition>().children.includes(sectionDefinition)) {
            // a row's field is that row's; the first row's outside one
            return sectionDefinition instanceof SectionCollectionDefinition
                ? this.page.get<SectionCollection>(sectionDefinition).getSections()[this.sectionOrdinal ?? 0]?.get<TField>(fieldDefinition)
                : this.page.get<SectionModel>(sectionDefinition).get<TField>(fieldDefinition);
        }

        // the field belongs to a different page definition, so fall back to the first instance of it on the form
        return this.form
            .getPagesFor(fieldDefinition.getPageDefinition())
            .flatMap(page => page.getFields<TField>(fieldDefinition))[0];
    }
}
