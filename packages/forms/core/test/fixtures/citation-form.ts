import { FieldDefinition } from "../../src/models/field-definition";
import { FieldModel, TValueType } from "../../src/models/field";
import { SectionDefinition } from "../../src/models/section-definition";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { BooleanFieldModel } from "../../src/models/boolean-field";
import { NumberFieldModel } from "../../src/models/number-field";
import { OptionFieldModel } from "../../src/models/option-field";
import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** The smallest shared-section form; like any fixture it is built once at module scope, owns its subclasses and never calls dispose(). */
export class TestCitationForm extends FormModel<any> { }
export class TestCitationPage extends PageModel { }
export class TestChargeSection extends SectionModel { }
export class TestViolatorSection extends SectionModel { }

export const citationForm = DefinitionFactory.form("test-citation", TestCitationForm, {});
export const citationPage = DefinitionFactory.page("citation", citationForm, TestCitationPage, { isRepeating: true });

export const violatorSection = DefinitionFactory.section("violator", citationPage, TestViolatorSection, { isShared: true });
export const chargeSection = DefinitionFactory.section("charge", citationPage, TestChargeSection);

export const violatorFields = defineFields(violatorSection, {
    dateOfBirth: { label: "Date of birth", ctor: StringFieldModel },
    driverLicenseNumber: { label: "Driver license number", ctor: StringFieldModel },
    firstName: { label: "First name", ctor: StringFieldModel }
});

export const chargeFields = defineFields(chargeSection, {
    fineAmount: { label: "Fine amount", ctor: NumberFieldModel },
    isSpeedingRelated: { label: "Speeding related", ctor: BooleanFieldModel },
    offenseCode: { label: "Offense code", ctor: OptionFieldModel },
    offenseDescription: { label: "Offense description", ctor: StringFieldModel }
});

/** Builds a fresh form with its pages; await `initialize()`, and seed values with `setValue`. */
export function createTestForm(): Promise<TestCitationForm> {
    return new TestCitationForm().initialize();
}

/** Returns a form with a second citation page appended, which is what makes per-page behaviour observable. */
export async function addCitationPage(form: TestCitationForm): Promise<TestCitationForm> {
    return form.addPage(await citationPage.createPage().initialize(), citationPage);
}

/** Sets one field on the page at `index`, walking the tree by hand rather than through `FormController`. */
export function setFieldValue<TValue extends TValueType>(
    form: TestCitationForm,
    sectionDefinition: SectionDefinition<SectionModel>,
    fieldDefinition: FieldDefinition<FieldModel<TValueType>>,
    value: TValue,
    pageIndex: number = 0): TestCitationForm {
    const pageCollection = form.get<PageCollection>(citationPage);
    const page = pageCollection.findPageByIndex(pageIndex);

    const section = page.get<SectionModel>(sectionDefinition);
    const updated = section.set(fieldDefinition, section.get<FieldModel<TValueType>>(fieldDefinition).setValue(value));

    return form.set(citationPage, pageCollection.replace(pageIndex, page.set(sectionDefinition, updated)));
}

/** Reads one field off the page at the given index. */
export function getFieldValue<TField extends FieldModel<TValueType>>(
    form: TestCitationForm,
    sectionDefinition: SectionDefinition<SectionModel>,
    fieldDefinition: FieldDefinition<TField>,
    pageIndex: number = 0): TField {
    return form
        .get<PageCollection>(citationPage)
        .findPageByIndex(pageIndex)
        .get<SectionModel>(sectionDefinition)
        .get<TField>(fieldDefinition);
}
