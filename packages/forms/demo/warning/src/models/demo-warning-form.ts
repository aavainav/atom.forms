import { formatIsoDate, formatMilitaryTime, militaryTimePattern, parseFormDate, warningWorkflow, IForm, IOptionValue, IPrintCopy, IReportPrefill, IWorkflow, FieldDefinition, FindOption, PageCollection, PageDefinition, StringFieldModel, WarningForm } from "@forms/core";
import { ValueListId } from "@forms/value-lists";

import { CATALOG_IDENTITY } from "../module";
import { DemoWarningMapper, IDemoWarningData } from "../mapping";
import { demoWarningValueLists, DemoWarningValueListId } from "../value-lists";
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

    public readonly printCopies: ReadonlyArray<IPrintCopy> = [
        {
            id: "person",
            name: "Person's copy",
            description: "The warning, handed to the person warned.",
            layout: "top-down",
            pages: [this.warningPage.name]
        }
    ];

    /** Returns the warning started from what a crash handed it: the person, their vehicle, and the crash's date, time and place as the stop's. A coded answer is looked up in the warning's own lists and left blank when they don't hold it. */
    public async applyPrefill(prefill: IReportPrefill, findOption: FindOption): Promise<this> {
        const { incident, person, vehicle } = prefill;
        // the model is found under its make, since a model's name is unique only within one
        const make = await this.findCode(findOption, ValueListId.vehicleMake, vehicle?.make);

        const data: IDemoWarningData = {
            personAddress: person.address,
            personCity: person.city,
            personDateOfBirth: this.readDate(person.dateOfBirth),
            personFirstName: person.firstName,
            personLastName: person.lastName,
            personSex: await this.findCode(findOption, DemoWarningValueListId.sex, person.sex),
            personState: await this.findCode(findOption, ValueListId.state, person.state),
            personZipCode: person.zipCode,
            // a date or time the warning can't read is left blank for the officer
            stopDate: this.readDate(incident.date),
            stopLocation: incident.location,
            stopTime: incident.time && militaryTimePattern.test(incident.time) ? incident.time : undefined,
            vehicleMake: make,
            vehicleModel: make && await this.findCode(findOption, ValueListId.vehicleModel, vehicle?.model, make.value),
            vehiclePlate: vehicle?.plate,
            vehiclePlateState: await this.findCode(findOption, ValueListId.state, vehicle?.plateState),
            vehicleYear: vehicle?.year
        };

        // the link back travels in the data, as a saved warning's does
        return this.populate({ data: { ...data, name: this.name, source: prefill.source, status: this.status, type: this.type, version: this.version } });
    }

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form.lockIssued().addBehaviorCollection(this.schema.behaviorCollection).addRuleCollection(this.schema.ruleCollection);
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

    /** Returns a form with the issued date and time locked, since Issue stamps them and nobody types them. */
    private lockIssued(): this {
        const collection = this.getWarningPageCollection();
        const page = collection.getFirstPage<WarningPageModel>();
        const section = page.getOfficerSection();
        const locked = section
            .set(section.issuedDate, section.getIssuedDate().setDisabled("form", true))
            .set(section.issuedTime, section.getIssuedTime().setDisabled("form", true));

        return this.set(this.warningPage, collection.replace(0, page.set(page.officerSection, locked)));
    }

    /** Returns a form with the given officer field set and closed, threading the change back up through the page collection. */
    private setOfficerValue(definition: FieldDefinition<StringFieldModel>, value: string): this {
        const collection = this.getWarningPageCollection();
        const page = collection.getFirstPage<WarningPageModel>();
        const section = page.getOfficerSection();
        const field = section.get<StringFieldModel>(definition).setValue(value).setDisabled("form", true);

        return this.set(this.warningPage, collection.replace(0, page.set(page.officerSection, section.set(definition, field))));
    }

    /** Finds a coded answer in one of the warning's lists; nothing for one not given or not held. */
    private async findCode(findOption: FindOption, listId: string, option?: IOptionValue, parentValue?: string): Promise<IOptionValue | undefined> {
        return option && (option.value || option.description) ? findOption(listId, option, parentValue) : undefined;
    }

    /** A date as the warning holds it, `YYYY-MM-DD`, read from either order a form writes; nothing for one it can't read. */
    private readDate(value?: string): string | undefined {
        const date = value ? parseFormDate(value) : undefined;

        // parsed at UTC midnight, so read back in UTC, or the date moves back a day in US time zones
        return date?.toISOString().slice(0, 10);
    }
}
