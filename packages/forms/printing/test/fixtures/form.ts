import { IPrintCopy, DefinitionFactory, FormModel, PageModel, Schema } from "@forms/core";

class PrintTestPage extends PageModel { }

/** A schema that builds nothing; the definitions are made below. */
class PrintTestSchema extends Schema { }

/** Builds a form carrying a page of each name given and declaring the copies given, initialized so controllers can load it. */
export async function createForm(name: string, pageNames: ReadonlyArray<string>, printCopies: ReadonlyArray<IPrintCopy> = []): Promise<FormModel<object>> {
    // a form class for each form, since a form class backs exactly one definition
    class PrintTestForm extends FormModel<object> {
        public readonly name: string = name;
        public readonly printCopies: ReadonlyArray<IPrintCopy> = printCopies;
    }

    const form = DefinitionFactory.form<PrintTestForm>(name, PrintTestForm, new PrintTestSchema());
    pageNames.forEach(pageName => DefinitionFactory.page<PrintTestPage>(pageName, form, PrintTestPage));

    return new PrintTestForm().initialize();
}
