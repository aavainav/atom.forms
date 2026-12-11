import { militaryTimePattern, parseFormDate, warningWorkflow, IForm, IOptionValue, IReportPrefill, IWorkflow, FindOption, PageCollection, PageDefinition, WarningForm } from "@forms/core";
import { ValueListId } from "@forms/value-lists";

import { CATALOG_IDENTITY } from "../module";
import { PublicContactOrWarningFormSchema } from "./public-contact-or-warning-form-schema";
import { RecordPageModel } from "./record-page/record-page";

import { IPublicContactOrWarningData, PublicContactOrWarningMapper } from "../mapping";
import { publicContactOrWarningValueLists, PublicContactOrWarningValueListId } from "../value-lists";

export interface IPublicContactOrWarningForm extends IForm {
}

export interface IPublicContactOrWarningFormModel extends IPublicContactOrWarningForm {
    readonly recordPage: PageDefinition<RecordPageModel>;
}

/** Represents the model for South Carolina Form 432 - Public Contact / Warning. */
export class PublicContactOrWarningFormModel extends WarningForm<IPublicContactOrWarningData> implements IPublicContactOrWarningFormModel {
    public readonly name: string = CATALOG_IDENTITY.name;
    public readonly description: string = CATALOG_IDENTITY.description;
    public readonly version: string = CATALOG_IDENTITY.version;

    public readonly mapper: PublicContactOrWarningMapper = new PublicContactOrWarningMapper();
    public readonly valueListIds: ReadonlyArray<string> = publicContactOrWarningValueLists.map(definition => definition.id);
    public readonly workflow: IWorkflow = warningWorkflow;

    private schema: PublicContactOrWarningFormSchema = this.getSchema<PublicContactOrWarningFormSchema>();
    public readonly recordPage: PageDefinition<RecordPageModel> = this.schema.recordPage;

    /** Returns the warning started from what a crash handed it: the person, their licence and vehicle, and the crash's county, date, time and coordinates as the stop's. A coded answer is looked up in the warning's own lists and left blank when they don't hold it. The route, the reasons and the officer are left to the officer. */
    public async applyPrefill(prefill: IReportPrefill, findOption: FindOption): Promise<this> {
        const { incident, person, vehicle } = prefill;
        // the model is found under its make, since a model's name is unique only within one
        const make = await this.findCode(findOption, ValueListId.vehicleMake, vehicle?.make);

        const data: IPublicContactOrWarningData = {
            personDateOfBirth: this.readDate(person.dateOfBirth),
            personDriverLicenseNumber: person.licenseNumber,
            personFirstName: person.firstName,
            personGender: await this.findCode(findOption, PublicContactOrWarningValueListId.gender, person.sex),
            personLastName: person.lastName,
            personLatitude: this.readCoordinate(incident.latitude),
            personLicensedState: await this.findCode(findOption, ValueListId.state, person.licenseState),
            personLongitude: this.readCoordinate(incident.longitude),
            personMiddleInitial: person.middleName?.trim().charAt(0) || undefined,
            personRace: await this.findCode(findOption, PublicContactOrWarningValueListId.raceEthnicity, person.race),
            stopCounty: await this.findCode(findOption, PublicContactOrWarningValueListId.county, incident.county),
            // a date or time the warning can't read is left blank for the officer
            stopDate: this.readDate(incident.date),
            stopTime: incident.time && militaryTimePattern.test(incident.time) ? incident.time : undefined,
            vehicleLicenseNumber: vehicle?.plate,
            vehicleMake: make,
            vehicleModel: make && await this.findCode(findOption, ValueListId.vehicleModel, vehicle?.model, make.value),
            vehicleState: await this.findCode(findOption, ValueListId.state, vehicle?.plateState),
            vehicleYear: vehicle?.year
        };

        // the link back travels in the data, as a saved warning's does
        return this.populate({ data: { ...data, name: this.name, source: prefill.source, status: this.status, type: this.type, version: this.version } });
    }

    public async initialize(): Promise<this> {
        const form = await super.initialize();
        return form.addBehaviorCollection(this.schema.behaviorCollection).addRuleCollection(this.schema.ruleCollection);
    }

    /** Retrieves the collection of record pages for the form. */
    public getRecordPageCollection(): PageCollection {
        return this.get<PageCollection>(this.recordPage);
    }

    /** The warning's number, which the report is known by; once the host has dealt one. */
    public getReportNumber(): string | undefined {
        return this.getRecordPageCollection().getFirstPage<RecordPageModel>().getAgencySection().getWarningNumber().getValue() || undefined;
    }

    /** What the warning's number is called. */
    public getReportNumberTerm(): string {
        return "warning number";
    }

    public setIssuedDate(): this {
        return this;
    }

    public setIssuedTime(): this {
        return this;
    }

    /** Returns the form unchanged; the host deals the warning's number as the report is started. */
    public setTicketNumber(): this {
        return this;
    }

    /** Finds a coded answer in one of the warning's lists; nothing for one not given or not held. */
    private async findCode(findOption: FindOption, listId: string, option?: IOptionValue, parentValue?: string): Promise<IOptionValue | undefined> {
        return option && (option.value || option.description) ? findOption(listId, option, parentValue) : undefined;
    }

    /** A coordinate as the warning's boxes hold it, exactly five decimals; nothing for one it can't read. */
    private readCoordinate(value?: string): string | undefined {
        const degrees = Number(value);
        return value && Number.isFinite(degrees) ? degrees.toFixed(5) : undefined;
    }

    /** A date as the warning holds it, `mm/dd/yyyy`, read from either order a form writes; nothing for one it can't read. */
    private readDate(value?: string): string | undefined {
        const date = value ? parseFormDate(value) : undefined;

        if (!date) {
            return undefined;
        }

        // parsed at UTC midnight, so read back in UTC, or the date moves back a day in US time zones
        const [year, month, day] = date.toISOString().slice(0, 10).split("-");
        return `${month}/${day}/${year}`;
    }
}
