import { formatIsoDate, formatMilitaryTime, warningWorkflow, IForm, IWorkflow, FieldDefinition, PageCollection, PageDefinition, StringFieldModel, WarningForm } from "@forms/core";

import { CATALOG_IDENTITY } from "../module";
import { DemoWarningMapper, IDemoWarningData } from "../mapping";
import { demoWarningValueLists } from "../value-lists";
import { DemoWarningFormSchema } from "./demo-warning-schema";
import { WarningPageModel } from "./warning-page/warning-page";

export interface IDemoWarningForm extends IForm {
}

export interface IDemoWarningFormModel extends IDemoWarningForm {
    readonly warningPage: PageDefinition<WarningPageModel>;
}

/** The demo warning: one page. The host deals the warning number; issuing it stamps when, and closes the form. */
export class DemoWarningFormModel extends WarningForm<IDemoWarningData> implements IDemoWarningFormModel {
    public readonly name: string = CATALOG_IDENTITY.name;
    public readonly description: string = CATALOG_IDENTITY.description;
    public readonly version: string = CATALOG_IDENTITY.version;

    public readonly mapper: DemoWarningMapper = new DemoWarningMapper();
    public readonly valueListIds: ReadonlyArray<string> = demoWarningValueLists.map(definition => definition.id);
    public readonly workflow: IWorkflow = warningWorkflow;

    private schema: DemoWarningFormSchema = this.getSchema<DemoWarningFormSchema>();

    public readonly warningPage: PageDefinition<WarningPageModel> = this.schema.warningPage;

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form.addRuleCollection(this.schema.ruleCollection);
    }

    /** The warning's number, which the report is known by; once the host has dealt one. */
    public getReportNumber(): string | undefined {
        const value = this.getWarningPage().getHeaderSection().getWarningNumber().getValue();
        return String(value) || undefined;
    }

    /** What the warning's number is called, as its "Warning #" box names it. */
    public getReportNumberTerm(): string {
        return "warning number";
    }

    /** Retrieves the single warning page. */
    public getWarningPage(): WarningPageModel {
        return this.getWarningPageCollection().getFirstPage<WarningPageModel>();
    }

    /** Retrieves the collection of warning pages, which holds one. */
    public getWarningPageCollection(): PageCollection {
        return this.get<PageCollection>(this.warningPage);
    }

    /** Returns a form with today's date stamped as the date issued, closed to editing. */
    public setIssuedDate(): this {
        return this.setOfficerValue(this.schema.officerFields.officerIssuedDate, formatIsoDate(new Date()));
    }

    /** Returns a form with the current time stamped as the time issued, closed to editing. */
    public setIssuedTime(): this {
        return this.setOfficerValue(this.schema.officerFields.officerIssuedTime, formatMilitaryTime(new Date()));
    }

    /** Returns the form unchanged; the host deals the warning's number as the report is started. */
    public setTicketNumber(): this {
        return this;
    }

    /** Returns a form with the given officer field set and closed, threading the change back up through the page collection. */
    private setOfficerValue(definition: FieldDefinition<StringFieldModel>, value: string): this {
        const collection = this.getWarningPageCollection();
        const page = collection.getFirstPage<WarningPageModel>();
        const section = page.getOfficerSection();
        const field = section.get<StringFieldModel>(definition).setValue(value).setIsEnabled(false);

        return this.set(this.warningPage, collection.replace(0, page.set(page.officerSection, section.set(definition, field))));
    }
}
