import type { FieldModel, TValueType } from "../models/field";
import type { FieldDefinition } from "../models/field-definition";
import type { FormModel } from "../models/form";
import type { PageDefinition } from "../models/page-definition";
import type { PageModel } from "../models/page";
import type { SectionModel } from "../models/section";

/** The scope a rule is validated against, bound to one page instance. */
export interface IRuleContext {
    /** The form being validated. */
    readonly form: FormModel<any>;
    /** The page instance the rule is being validated against. */
    readonly page: PageModel;

    /** Gets the field for the specified definition, or undefined when no field could be resolved. */
    getField<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): TField | undefined;
}

/** Represents the form and page scope a rule is validated against. */
export class RuleContext implements IRuleContext {
    public readonly form: FormModel<any>;
    public readonly page: PageModel;

    constructor(form: FormModel<any>, page: PageModel) {
        this.form = form;
        this.page = page;
    }

    public getField<TField extends FieldModel<TValueType>>(fieldDefinition: FieldDefinition<TField>): TField | undefined {
        const sectionDefinition = fieldDefinition.getSectionDefinition();

        if (this.page.getDefinition<PageDefinition>().children.includes(sectionDefinition)) {
            return this.page.get<SectionModel>(sectionDefinition).get<TField>(fieldDefinition);
        }

        // the field belongs to a different page definition, so fall back to the first instance of it on the form
        return this.form
            .getPagesFor(fieldDefinition.getPageDefinition())
            .flatMap(page => page.getFields<TField>(fieldDefinition))[0];
    }
}
