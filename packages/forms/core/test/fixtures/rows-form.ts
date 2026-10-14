import { BooleanFieldModel } from "../../src/models/boolean-field";
import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FieldModel, TValueType } from "../../src/models/field";
import { FieldDefinition } from "../../src/models/field-definition";
import { FormModel } from "../../src/models/form";
import { OptionFieldModel } from "../../src/models/option-field";
import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** The smallest tree with a section collection: one page with an ordinary title section, three rows -- each with a name, a number, a seat, whether they were belted and a position the form numbers -- and a second collection of two seat rows. */
export class TestRowsForm extends FormModel<any> { }
export class TestRowsPage extends PageModel { }
export class TestRowSection extends SectionModel { }
export class TestTitleSection extends SectionModel { }
export class TestSeatSection extends SectionModel { }

export const rowsForm = DefinitionFactory.form("test-rows-form", TestRowsForm, {});
export const rowsPage = DefinitionFactory.page("rows-page", rowsForm, TestRowsPage);
export const titleSection = DefinitionFactory.section("title", rowsPage, TestTitleSection);
export const rowsDefinition = DefinitionFactory.sectionCollection("rows", rowsPage, TestRowSection, 3);
export const seatsDefinition = DefinitionFactory.sectionCollection("seats", rowsPage, TestSeatSection, 2);

export const titleFields = defineFields(titleSection, {
    title: { label: "Title", ctor: StringFieldModel }
});

export const rowFields = defineFields(rowsDefinition, {
    name: { label: "Name", ctor: StringFieldModel },
    number: { label: "Number", ctor: StringFieldModel },
    seat: { label: "Seat", ctor: OptionFieldModel },
    belted: { label: "Belted", ctor: BooleanFieldModel },
    position: { label: "Position", ctor: StringFieldModel, isAutoNumbered: true }
});

export const seatFields = defineFields(seatsDefinition, {
    label: { label: "Label", ctor: StringFieldModel }
});

export function createRowsForm(): Promise<TestRowsForm> {
    return new TestRowsForm().initialize();
}

/** The row at `index` on the form's only page. */
export function getRow(form: TestRowsForm, index: number): TestRowSection {
    return form.get<PageCollection>(rowsPage).pages[0].get<SectionCollection<TestRowSection>>(rowsDefinition).getSections()[index];
}

/** Sets one field of the row at `index` on the form's only page. */
export function setRowValue(form: TestRowsForm, index: number, fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: TValueType): TestRowsForm {
    const collection = form.get<PageCollection>(rowsPage);
    const page = collection.pages[0];
    const rows = page.get<SectionCollection<TestRowSection>>(rowsDefinition);
    const row = rows.getSections()[index];

    return form.set(rowsPage, collection.replace(0, page.set(rowsDefinition, rows.replace(index, row.set(fieldDefinition, row.get<FieldModel<TValueType>>(fieldDefinition).setValue(value))))));
}
