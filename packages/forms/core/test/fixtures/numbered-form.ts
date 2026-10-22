import { DefinitionFactory, defineFields } from "../../src/models/definition-factory";
import { FormModel } from "../../src/models/form";
import { IPagePosition } from "../../src/models/numbering";
import { PageCollection } from "../../src/models/page-collection";
import { PageModel } from "../../src/models/page";
import { SectionModel } from "../../src/models/section";
import { StringFieldModel } from "../../src/models/string-field";

/** A citation whose every charge page is issued under a number the host deals: one repeating page, its charge holding the number and a description. */
export class TestNumberedForm extends FormModel<any> { }
export class TestChargePage extends PageModel { }
export class TestNumberedChargeSection extends SectionModel { }

export const numberedForm = DefinitionFactory.form("test-numbered-form", TestNumberedForm, {});
export const chargePage = DefinitionFactory.page("charge", numberedForm, TestChargePage, { isRepeating: true });
export const numberedChargeSection = DefinitionFactory.section("numbered-charge", chargePage, TestNumberedChargeSection);

export const numberedChargeFields = defineFields(numberedChargeSection, {
    ticketNumber: { label: "Ticket #", ctor: StringFieldModel, numberedBy: "host" },
    description: { label: "Description", ctor: StringFieldModel }
});

export function createNumberedForm(): Promise<TestNumberedForm> {
    return new TestNumberedForm().initialize();
}

/** The ticket number on each charge page, in order. */
export function getTicketNumbers(form: FormModel<any>): Array<string> {
    return form.get<PageCollection>(chargePage).getPages<PageModel>().map(page => String(page.get<SectionModel>(numberedChargeSection).get<StringFieldModel>(numberedChargeFields.ticketNumber).getValue()));
}

/** Deals numbers from a sequence of its own, saying what it was asked for. */
export function createDealer() {
    const asked: Array<IPagePosition> = [];
    let next = 41;

    return {
        asked,
        assign: async (page: IPagePosition) => {
            asked.push(page);
            return `T-${next++}`;
        }
    };
}
