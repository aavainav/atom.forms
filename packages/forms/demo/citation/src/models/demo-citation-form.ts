import { citationWorkflow, formatIsoDate, formatMilitaryTime, militaryTimePattern, parseFormDate, IForm, IOptionValue, IPrintCopy, IReportPrefill, IReportPrefillViolation, IWorkflow, CitationForm, FieldDefinition, FindOption, FindViolation, PageCollection, PageDefinition, StringFieldModel } from "@forms/core";
import { ValueListId } from "@forms/value-lists";

import { CATALOG_IDENTITY } from "../module";
import { DemoCitationMapper, IDemoCitationChargeData, IDemoCitationData } from "../mapping";
import { demoCitationValueLists, DemoCitationValueListId } from "../value-lists";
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

    public readonly printCopies: ReadonlyArray<IPrintCopy> = [
        {
            id: "violator",
            name: "Violator copy",
            description: "Every citation page and the notice, handed to the person cited.",
            layout: "top-down",
            pages: [this.citationPage.name, this.noticePage.name]
        },
        {
            id: "court",
            name: "Court copy",
            description: "The citation pages alone, filed with the court.",
            layout: "top-down",
            pages: [this.citationPage.name]
        }
    ];

    /** Returns the citation started from what a crash handed it: the person as the violator, their vehicle, and each charge the citation's list holds, a page each, with the crash's date, time and place. A coded answer or charge the citation's lists don't hold is left blank. */
    public async applyPrefill(prefill: IReportPrefill, findOption: FindOption, findViolation: FindViolation): Promise<this> {
        const { incident, person, vehicle } = prefill;
        const date = this.readDate(incident.date);
        // the model is found under its make, since a model's name is unique only within one
        const make = await this.findCode(findOption, ValueListId.vehicleMake, vehicle?.make);
        const [first, ...rest] = await this.findCharges(findViolation, prefill.violations);

        // one stop gives one date, time and place, so every charge takes the crash's
        const occurred: IDemoCitationChargeData = {
            chargeLocation: incident.location,
            chargeViolationDate: date,
            // a time the citation can't read is left blank rather than keeping today's
            chargeViolationTime: incident.time && militaryTimePattern.test(incident.time) ? incident.time : ""
        };

        const data: IDemoCitationData = {
            ...this.toCharge(first),
            ...occurred,
            additionalCharges: rest.map(charge => ({ ...this.toCharge(charge), ...occurred })),
            vehicleMake: make,
            vehicleModel: make && await this.findCode(findOption, ValueListId.vehicleModel, vehicle?.model, make.value),
            vehiclePlate: vehicle?.plate,
            vehiclePlateState: await this.findCode(findOption, ValueListId.state, vehicle?.plateState),
            vehicleYear: vehicle?.year,
            violatorAddress: person.address,
            violatorCity: person.city,
            violatorDateOfBirth: this.readDate(person.dateOfBirth),
            violatorFirstName: person.firstName,
            violatorLastName: person.lastName,
            violatorSex: await this.findCode(findOption, DemoCitationValueListId.sex, person.sex),
            violatorState: await this.findCode(findOption, ValueListId.state, person.state),
            violatorZipCode: person.zipCode
        };

        // the link back travels in the data, as a saved citation's does
        const populated = (await this.populate({ data: { ...data, name: this.name, source: prefill.source, status: this.status, type: this.type, version: this.version } }))
            .lockCharges(first ? rest.length + 1 : 0, !date);

        // the crash's date stays closed, as the stamp was; one the citation can't read is cleared and opened for the officer
        return date ? populated : populated.setChargeValue(this.schema.chargeFields.chargeViolationDate, "", true);
    }

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form.addBehaviorCollection(this.schema.behaviorCollection).addRuleCollection(this.schema.ruleCollection);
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
        const value = this.getCitationPageCollection().getFirstPage<CitationPageModel>().getChargeSection().getCitationNumber().getValue();
        return String(value) || undefined;
    }

    /** What the citation's number is called, as its "Citation #" box names it. */
    public getReportNumberTerm(): string {
        return "citation number";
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

    /** Returns the form unchanged -- the host deals each charge's citation number, through the report editor, as the page comes into being. */
    public setTicketNumber(): this {
        return this;
    }

    /** Returns a form with the current time stamped on the first violation; unlike the date, the officer may correct it. */
    public setTimeOfViolation(): this {
        return this.setChargeValue(this.schema.chargeFields.chargeViolationTime, formatMilitaryTime(new Date()), true);
    }

    /** Looks each of the crash's charges up in the citation's violation list, in order; one the list doesn't hold, or can't tell, is left for the officer to pick. */
    private async findCharges(findViolation: FindViolation, violations: ReadonlyArray<IReportPrefillViolation> = []): Promise<Array<IReportPrefillViolation>> {
        const found = await Promise.all(violations.map(violation => findViolation(this.violationListId, violation)));
        return found.filter((violation): violation is IReportPrefillViolation => violation !== undefined);
    }

    /** Finds a coded answer in one of the citation's lists; nothing for one not given or not held. */
    private async findCode(findOption: FindOption, listId: string, option?: IOptionValue, parentValue?: string): Promise<IOptionValue | undefined> {
        return option && (option.value || option.description) ? findOption(listId, option, parentValue) : undefined;
    }

    /** Returns the form with the first `count` pages' charges locked, as a charge picked from the list is; a page after the first takes the first's date, open only when the crash's couldn't be read. */
    private lockCharges(count: number, isDateOpen: boolean): this {
        return this.mapPages<CitationPageModel>(this.citationPage, (page, index) => {
            if (index >= count) {
                return page;
            }

            const section = page.getChargeSection();
            let locked = section
                .set(section.statute, section.getStatute().setDisabled("form", true))
                .set(section.description, section.getDescription().setDisabled("form", true));

            if (!locked.getFine().getIsEmpty()) {
                locked = locked.set(locked.fine, locked.getFine().setDisabled("form", true));
            }

            if (index > 0) {
                locked = locked.set(locked.violationDate, locked.getViolationDate().setDisabled("form", !isDateOpen));
            }

            return page.set(page.chargeSection, locked);
        });
    }

    /** A date as the citation holds it, `YYYY-MM-DD`, read from either order a form writes; nothing for one it can't read. */
    private readDate(value?: string): string | undefined {
        const date = value ? parseFormDate(value) : undefined;

        // parsed at UTC midnight, so read back in UTC, or the date moves back a day in US time zones
        return date?.toISOString().slice(0, 10);
    }

    /** Returns a form with the given charge field set on the first citation page, threading the change back up through the page collection. */
    private setChargeValue(definition: FieldDefinition<StringFieldModel>, value: string, isEnabled: boolean): this {
        const collection = this.getCitationPageCollection();
        const page = collection.getFirstPage<CitationPageModel>();
        const section = page.getChargeSection();
        const field = section.get<StringFieldModel>(definition).setValue(value).setDisabled("form", !isEnabled);

        return this.set(this.citationPage, collection.replace(0, page.set(page.chargeSection, section.set(definition, field))));
    }

    /** A charge as the citation's list words it; nothing for none. */
    private toCharge(violation?: IReportPrefillViolation): IDemoCitationChargeData {
        return violation ? { chargeDescription: violation.description, chargeFine: violation.fine, chargeStatute: violation.statute } : {};
    }
}
