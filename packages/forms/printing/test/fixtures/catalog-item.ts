import { IResolvedFormCatalogItem } from "@forms/catalog";
import { DefinitionFactory, FormModel, PageModel, Schema } from "@forms/core";

class PrintTestPage extends PageModel { }

/** A schema that builds nothing; printing never constructs one. */
class PrintTestSchema extends Schema { }

/** A resolved catalog item whose form carries a page of each name given; printing reads only the name and the form's page definitions. */
export function catalogItem(name: string, ...pageNames: Array<string>): IResolvedFormCatalogItem {
    // a form class for each item, since a form class backs exactly one definition
    class PrintTestForm extends FormModel<any> { }

    const form = DefinitionFactory.form(name, PrintTestForm, new PrintTestSchema());
    pageNames.forEach(pageName => DefinitionFactory.page(pageName, form, PrintTestPage));

    return {
        name,
        description: name,
        type: "none",
        version: "1.0.0",
        load: () => Promise.reject(new Error("not expected to be called on an already-resolved item")),
        ctor: PrintTestForm,
        schema: PrintTestSchema,
        component: () => null
    };
}
