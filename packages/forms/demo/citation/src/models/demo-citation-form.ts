import { citationWorkflow, formatIsoDate, formatMilitaryTime, IForm, IWorkflow, CitationForm, FieldDefinition, PageCollection, PageDefinition, StringFieldModel } from "@forms/core";

import { CATALOG_IDENTITY } from "../module";
import { DemoCitationMapper, IDemoCitationData } from "../mapping";
import { demoCitationValueLists } from "../value-lists";
import { DemoCitationViolationListId } from "../violations";
import { DemoCitationFormSchema } from "./demo-citation-schema";
import { CitationPageModel } from "./citation-page/citation-page";
import { NoticePageModel } from "./notice-page/notice-page";

export interface IDemoCitationForm extends IForm {
}

export interface IDemoCitationFormModel extends IDemoCitationForm {
    readonly citationPage: PageDefinition<CitationPageModel>;
    readonly noticePage: PageDefinition<NoticePageModel>;
}

/** The demo citation: a citation page per violation, then the notice page. The host deals the citation number; the form stamps when the violation happened. */
export class DemoCitationFormModel extends CitationForm<IDemoCitationData> implements IDemoCitationFormModel {
    public readonly name: string = CATALOG_IDENTITY.name;
    public readonly description: string = CATALOG_IDENTITY.description;
    public readonly version: string = CATALOG_IDENTITY.version;

    public readonly mapper: DemoCitationMapper = new DemoCitationMapper();
    public readonly valueListIds: ReadonlyArray<string> = demoCitationValueLists.map(definition => definition.id);
    public readonly violationListId: string = DemoCitationViolationListId.violation;
    public readonly workflow: IWorkflow = citationWorkflow;

    private schema: DemoCitationFormSchema = this.getSchema<DemoCitationFormSchema>();

    public readonly citationPage: PageDefinition<CitationPageModel> = this.schema.citationPage;
    public readonly noticePage: PageDefinition<NoticePageModel> = this.schema.noticePage;

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form.addRuleCollection(this.schema.ruleCollection);
    }

    /** Retrieves the collection of citation pages, one per violation. */
    public getCitationPageCollection(): PageCollection {
        return this.get<PageCollection>(this.citationPage);
    }

    /** Retrieves every citation page, one per violation, in order. */
    public getCitationPages(): Array<CitationPageModel> {
        return this.getCitationPageCollection().getPages<CitationPageModel>();
    }

    /** The first charge's citation number, which the report is known by; once the host has dealt one. Each further charge has its own. */
    public getReportNumber(): string | undefined {
        const value = this.getCitationPages()[0]?.getChargeSection().getCitationNumber().getValue();
        return (Array.isArray(value) ? value[0] : value) || undefined;
    }

    /** Retrieves the single notice page of the form. */
    public getNoticePage(): NoticePageModel {
        return this.getNoticePageCollection().getFirstPage<NoticePageModel>();
    }

    /** Retrieves the collection of notice pages, which holds one. */
    public getNoticePageCollection(): PageCollection {
        return this.get<PageCollection>(this.noticePage);
    }

    /** Returns a form with today's date stamped on the first violation, and that box closed to editing. */
    public setDateOfViolation(): this {
        return this.setChargeValue(this.schema.chargeFields.chargeViolationDate, formatIsoDate(new Date()), false);
    }

    /** Returns the form unchanged; the demo prints no date of issue apart from the date of the violation. */
    public setIssuedDate(): this {
        return this;
    }

    /** Returns the form unchanged; the demo prints no time of issue apart from the time of the violation. */
    public setIssuedTime(): this {
        return this;
    }

    /** Returns the form unchanged -- the host deals each charge's citation number, through the viewer, as the page comes into being. */
    public setTicketNumber(): this {
        return this;
    }

    /** Returns a form with the current time stamped on the first violation; unlike the date, the officer may correct it. */
    public setTimeOfViolation(): this {
        return this.setChargeValue(this.schema.chargeFields.chargeViolationTime, formatMilitaryTime(new Date()), true);
    }

    /** Returns a form with the given charge field set on the first citation page, threading the change back up through the page collection. */
    private setChargeValue(definition: FieldDefinition<StringFieldModel>, value: string, isEnabled: boolean): this {
        const collection = this.getCitationPageCollection();
        const page = collection.getFirstPage<CitationPageModel>();
        const section = page.getChargeSection();
        const field = section.get<StringFieldModel>(definition).setValue(value).setIsEnabled(isEnabled);

        return this.set(this.citationPage, collection.replace(0, page.set(page.chargeSection, section.set(definition, field))));
    }
}
