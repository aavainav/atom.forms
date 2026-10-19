import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FieldDefinition } from "../../src/models/field-definition";
import { FieldModel, TValueType } from "../../src/models/field";
import { FormModel } from "../../src/models/form";
import { HiddenFieldModel } from "../../src/models/hidden-field";
import { PageCollection } from "../../src/models/page-collection";
import { PageDefinition } from "../../src/models/page-definition";
import { PageModel } from "../../src/models/page";
import { IPageLink } from "../../src/models/page-link";
import { SectionDefinition } from "../../src/models/section-definition";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** A crash-shaped form: person pages each pointing at a unit page, the way the TR-310 links them. Built once, with its own subclasses. */
export class LinkedTestForm extends FormModel<any> {
    public readonly pageLinks: ReadonlyArray<IPageLink> = [personUnitLink];
}

export class LinkedTestPersonPage extends PageModel { }
/** Stamps its own id as it is created, as the TR-310's unit page does. */
export class LinkedTestUnitPage extends PageModel {
    public async initialize(): Promise<this> {
        const page = await super.initialize();
        const section = page.get<SectionModel>(unitSection);

        return page.set(unitSection, section.set(unitFields.unitId, section.get<HiddenFieldModel>(unitFields.unitId).setValue(crypto.randomUUID())));
    }
}

export class LinkedTestPersonSection extends SectionModel { }
export class LinkedTestUnitSection extends SectionModel { }

export const linkedForm = DefinitionFactory.form("linked-test", LinkedTestForm, {});
export const personPage = DefinitionFactory.page("person", linkedForm, LinkedTestPersonPage, { isRepeating: true });
export const unitPage = DefinitionFactory.page("unit", linkedForm, LinkedTestUnitPage, { isRepeating: true });

export const personSection = DefinitionFactory.section("person-header", personPage, LinkedTestPersonSection);
export const unitSection = DefinitionFactory.section("unit-header", unitPage, LinkedTestUnitSection);

export const personFields = defineFields(personSection, {
    name: { label: "Name", ctor: StringFieldModel },
    unitId: { label: "Unit Link", ctor: HiddenFieldModel },
    unitNumber: { label: "Unit #", ctor: StringFieldModel }
});

export const unitFields = defineFields(unitSection, {
    unitId: { label: "Unit Id", ctor: HiddenFieldModel },
    unitType: { label: "Unit Type", ctor: StringFieldModel }
});

/** A person page points at its unit page. */
export const personUnitLink: IPageLink = { from: personFields.unitId, isPaired: true, to: unitFields.unitId };

/** Sets one field on the page at the given position. */
function setValue(form: LinkedTestForm, pageDefinition: PageDefinition, sectionDefinition: SectionDefinition<SectionModel>, fieldDefinition: FieldDefinition<FieldModel<TValueType>>, value: string, index: number): LinkedTestForm {
    const collection = form.get<PageCollection>(pageDefinition);
    const page = collection.findPageByIndex(index);
    const section = page.get<SectionModel>(sectionDefinition);

    return form.set(pageDefinition, collection.replace(index, page.set(sectionDefinition, section.set(fieldDefinition, section.get<FieldModel<TValueType>>(fieldDefinition).setValue(value)))));
}

/** Builds a form holding the units and persons given, in order: each unit by its id and type, each person by its name and the unit id it points at. */
export async function createLinkedForm(
    units: ReadonlyArray<{ readonly id: string; readonly type: string }>,
    persons: ReadonlyArray<{ readonly name: string; readonly unitId: string }>): Promise<LinkedTestForm> {
    // initialize() opens with one page of each
    let form = await new LinkedTestForm().initialize();

    for (let index = 1; index < units.length; index++) {
        form = form.addPage(await unitPage.createPage().initialize(), unitPage);
    }

    for (let index = 1; index < persons.length; index++) {
        form = form.addPage(await personPage.createPage().initialize(), personPage);
    }

    units.forEach((unit, index) => {
        form = setValue(form, unitPage, unitSection, unitFields.unitId, unit.id, index);
        form = setValue(form, unitPage, unitSection, unitFields.unitType, unit.type, index);
    });

    persons.forEach((person, index) => {
        form = setValue(form, personPage, personSection, personFields.name, person.name, index);
        form = setValue(form, personPage, personSection, personFields.unitId, person.unitId, index);
    });

    return form;
}
