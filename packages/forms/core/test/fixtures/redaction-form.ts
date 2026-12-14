import { BehaviorCollection } from "../../src/behaviors/behavior-collection";
import { ClearFieldBehavior } from "../../src/behaviors/clear-field-behavior";
import { IFormMapper } from "../../src/mapping/form-mapper";
import { defineFields, DefinitionFactory } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { PageModel } from "../../src/models/page";
import { SectionCollection } from "../../src/models/section-collection";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** What the test report publishes: the value of every box, page by page. */
export interface ITestRedactionData {
    /** Every box's value, in order, a passenger row's included. */
    readonly values: ReadonlyArray<string | string[]>;
}

/** A crash's drivers, a page each: who they are, their plate and its year, and two passengers riding with them. A new plate clears its year. */
export class TestRedactionForm extends FormModel<ITestRedactionData> {
    public readonly mapper: IFormMapper<TestRedactionForm, ITestRedactionData> = redactionMapper;

    public async initialize(): Promise<this> {
        const form = await super.initialize();
        return form.addBehaviorCollection(behaviors);
    }
}
class TestRedactionPage extends PageModel { }
class TestRedactionSection extends SectionModel { }

const redactionForm = DefinitionFactory.form("test-redaction-form", TestRedactionForm, {});
export const driverPage = DefinitionFactory.page("driver-page", redactionForm, TestRedactionPage, { isRepeating: true });
const driverSection = DefinitionFactory.section("driver", driverPage, TestRedactionSection);
const passengersSection = DefinitionFactory.sectionCollection("passengers", driverPage, TestRedactionSection, 2);

const driverFields = defineFields(driverSection, {
    firstName: { label: "First name", ctor: StringFieldModel, personal: "person" },
    plate: { label: "Plate", ctor: StringFieldModel, personal: "vehicle" },
    plateYear: { label: "Plate year", ctor: StringFieldModel }
});

const passengerFields = defineFields(passengersSection, {
    passengerName: { label: "Passenger name", ctor: StringFieldModel, personal: "person" }
});

// a plate's year is that plate's, so a new plate clears it
const behaviors = new BehaviorCollection().addBehavior(new ClearFieldBehavior(driverFields.plateYear, driverFields.plate));

/** Publishes every box, as a form's own mapper does; it loads nothing, since the tests fill the boxes themselves. */
const redactionMapper: IFormMapper<TestRedactionForm, ITestRedactionData> = {
    extract: form => ({ values: form.getPagesFor(driverPage).flatMap(page => getBoxes(page).map(box => box.getValue())) }),
    populate: form => form
};

/** Every box on a driver's page, in order, a passenger row's included. */
export function getBoxes(page: PageModel): Array<StringFieldModel> {
    return [...Object.values(driverFields), ...Object.values(passengerFields)].flatMap(definition => page.getFields<StringFieldModel>(definition));
}

/** Builds the report with two drivers, each box holding its own name and where it sits ("plate-1", "passenger-name-0-1"), but the boxes whose value is in `blanks`, which are left blank. */
export async function createRedactionForm(blanks: ReadonlyArray<string> = []): Promise<TestRedactionForm> {
    const form = await new TestRedactionForm().initialize();
    const twoDrivers = form.addPage(await driverPage.createPage().initialize(), driverPage);

    return twoDrivers.mapPages<TestRedactionPage>(driverPage, (page, pageIndex) => {
        const passengers = page.get<SectionCollection<SectionModel>>(passengersSection);

        return page
            .set(driverSection, fill(page.get<SectionModel>(driverSection), `${pageIndex}`, blanks))
            .set(passengersSection, passengers.getSections<SectionModel>().reduce((rows, row, rowIndex) => rows.replace(rowIndex, fill(row, `${pageIndex}-${rowIndex}`, blanks)), passengers));
    });
}

/** The section with each box holding its own name, followed by where it sits, but those whose value is in `blanks`. */
function fill(section: SectionModel, place: string, blanks: ReadonlyArray<string>): SectionModel {
    return section.getChildDefinitions().reduce((filled, definition) => {
        const value = `${definition.name}-${place}`;
        return blanks.includes(value) ? filled : filled.set(definition, filled.get<StringFieldModel>(definition).setValue(value));
    }, section);
}
