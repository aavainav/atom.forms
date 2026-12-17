import { defineFields, IPrintCopy, DefinitionFactory, FieldDefinition, FormModel, PageModel, Schema, SectionModel, StringFieldModel } from "@forms/core";

class PrintTestPage extends PageModel { }
class PrintTestSection extends SectionModel { }

/** A schema that builds nothing; the definitions are made below. */
class PrintTestSchema extends Schema { }

/** The boxes of the form `createPersonalForm` builds. */
export interface IPersonalFields {
    /** A person's last name, tagged `person`. */
    readonly lastName: FieldDefinition<StringFieldModel>;
    /** A box holding nothing personal. */
    readonly notes: FieldDefinition<StringFieldModel>;
    /** A vehicle's plate, tagged `vehicle`. */
    readonly plate: FieldDefinition<StringFieldModel>;
}

/** A form holding personal information, with the definitions its boxes are read by. */
export interface IPersonalForm {
    /** The definitions of its boxes. */
    readonly fields: IPersonalFields;
    /** The form, initialized so controllers can load it. */
    readonly form: FormModel<object>;
}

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

/** Builds a form of one page, `person-page`, holding a last name, a plate and a box holding nothing personal, each answered with its label, and declaring the copies given. */
export async function createPersonalForm(printCopies: ReadonlyArray<IPrintCopy> = []): Promise<IPersonalForm> {
    class PrintTestPersonalForm extends FormModel<object> {
        public readonly name: string = "crash";
        public readonly printCopies: ReadonlyArray<IPrintCopy> = printCopies;
    }

    const form = DefinitionFactory.form<PrintTestPersonalForm>("crash", PrintTestPersonalForm, new PrintTestSchema());
    const page = DefinitionFactory.page<PrintTestPage>("person-page", form, PrintTestPage);
    const section = DefinitionFactory.section<PrintTestSection>("person", page, PrintTestSection);
    const fields = defineFields(section, {
        lastName: { label: "Last name", ctor: StringFieldModel, personal: "person" },
        notes: { label: "Notes", ctor: StringFieldModel },
        plate: { label: "Plate", ctor: StringFieldModel, personal: "vehicle" }
    });

    // answered, since a blank box has nothing to black out
    const created = await new PrintTestPersonalForm().initialize();
    const answered = created.mapPages<PrintTestPage>(page, held => held.set(section, Object.values(fields).reduce((person, field) => person.set(field, person.get<StringFieldModel>(field).setValue(field.label)), held.get<PrintTestSection>(section))));

    return { fields, form: answered };
}
