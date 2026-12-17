import { IFormCatalogItem, IFormCatalogService } from "@forms/catalog";
import {
    defineFields,
    withChanges,
    IFormIdentity,
    IOptionValue,
    IReportData,
    IReportPrefill,
    IReportPrefillViolation,
    CitationForm,
    DefinitionFactory,
    FindOption,
    FindViolation,
    PageCollection,
    PageModel,
    Schema,
    SectionModel,
    StringFieldModel,
    WarningForm
} from "@forms/core";

/** A citation a crash's person can be cited on: one charge page, its ticket number dealt by the host, which looks the person's sex and charges up in its own lists. */
export class NumberedCitationForm extends CitationForm<IReportData> {
    public readonly charges?: ReadonlyArray<IReportPrefillViolation | undefined>;
    public readonly name: string = "Numbered Citation";
    public readonly sex?: IOptionValue;
    public readonly version: string = "1.0";

    public async applyPrefill(prefill: IReportPrefill, findOption: FindOption, findViolation: FindViolation): Promise<this> {
        const sex = prefill.person.sex && await findOption("fake:sex", prefill.person.sex);
        const charges = await Promise.all((prefill.violations ?? []).map(violation => findViolation("fake:violation", violation)));

        return withChanges(this.setSource(prefill.source), { charges, sex });
    }

    public getReportNumber(): string | undefined {
        const value = this.get<PageCollection>(chargePage).getFirstPage<PageModel>().get<SectionModel>(chargeSection).get<StringFieldModel>(chargeFields.ticketNumber).getValue();
        return String(value) || undefined;
    }

    public getReportNumberTerm(): string {
        return "ticket number";
    }

    public setDateOfViolation(): this { return this; }
    public setIssuedDate(): this { return this; }
    public setIssuedTime(): this { return this; }
    public setTicketNumber(): this { return this; }
    public setTimeOfViolation(): this { return this; }
}

/** A warning with no pages, so nothing on it waits for the host's number. */
export class PlainWarningForm extends WarningForm<IReportData> {
    public readonly name: string = "Plain Warning";
    public readonly version: string = "1.0";

    public setIssuedDate(): this { return this; }
    public setIssuedTime(): this { return this; }
    public setTicketNumber(): this { return this; }
}

class ChildFormSchema extends Schema {
}

class ChargePageModel extends PageModel {
}

class ChargeSectionModel extends SectionModel {
}

export const numberedCitationForm = DefinitionFactory.form("numbered-citation-form", NumberedCitationForm, {});
export const chargePage = DefinitionFactory.page("charge", numberedCitationForm, ChargePageModel, { isRepeating: true });
export const chargeSection = DefinitionFactory.section("charge-section", chargePage, ChargeSectionModel);
export const chargeFields = defineFields(chargeSection, {
    ticketNumber: { label: "Ticket #", ctor: StringFieldModel, numberedBy: "host" }
});

DefinitionFactory.form("plain-warning-form", PlainWarningForm, {});

export const numberedCitation: Required<IFormIdentity> = { name: "Numbered Citation", version: "1.0" };
export const plainWarning: Required<IFormIdentity> = { name: "Plain Warning", version: "1.0" };

const items: ReadonlyArray<IFormCatalogItem> = [
    { ...numberedCitation, description: "", type: "citation", load: async () => ({ ctor: NumberedCitationForm, schema: ChildFormSchema, component: () => null }) },
    { ...plainWarning, description: "", type: "warning", load: async () => ({ ctor: PlainWarningForm, schema: ChildFormSchema, component: () => null }) }
];

/** A catalog holding the two forms a report can be started on, resolved by name. */
export function createChildFormCatalog(): IFormCatalogService {
    return {
        catalogItems: new Map(),
        get: async identity => {
            const item = items.find(entry => entry.name === identity.name);

            if (!item) {
                throw new Error(`No form called ${identity.name}.`);
            }

            return { ...item, ...(await item.load()) };
        },
        getLatestVersions: async () => new Map(items.map(item => [item.name, item]))
    };
}
