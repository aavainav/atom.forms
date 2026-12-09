import { citationWorkflow, formatMilitaryTime, formatUsDate, militaryTimePattern, parseFormDate, IForm, IFormVariant, IOptionValue, IReportPrefill, IReportPrefillPerson, IReportPrefillViolation, IWorkflow, BooleanFieldModel, CitationForm, FieldDefinition, FieldModel, FindOption, FindViolation, NumberFieldModel, PageCollection, PageDefinition, PageModel, SectionDefinition, SectionModel, StringFieldModel, TValueType } from "@forms/core";
import { ValueListId } from "@forms/value-lists";
import { CATALOG_IDENTITY } from "../module";
import { IS438Data, IS438TrialViolationData, IS438ViolationData, S438CitationType, S438Mapper } from "../mapping";
import { S438ValueListId } from "../value-lists";
import { S438ViolationListId } from "../violations";
import { S438FormSchema } from "./s438-form-schema";
import { FrontPageModel } from "./front-page/front-page";
import { NoticePageModel } from "./notice-page/notice-page";
import { TrialPageModel } from "./trial-page/trial-page";

export interface IS438Form extends IForm {
}

/** The S438 citation's page definitions. A citation is on the front or the trial pages, never both, and the notice page follows either. */
export interface IS438FormModel extends IS438Form {
    /** The court copy's page, one per charge. */
    readonly frontPage: PageDefinition<FrontPageModel>;
    /** The trial copy's page, one per charge. */
    readonly trialPage: PageDefinition<TrialPageModel>;
    /** The printed notice text, with no sections. */
    readonly noticePage: PageDefinition<NoticePageModel>;
}

/** The boxes a charge picked from the list fills, which the front and trial copies' violation sections both carry. */
interface IS438ChargeFields {
    readonly courtAppearanceRequiredNo: FieldDefinition<BooleanFieldModel>;
    readonly courtAppearanceRequiredYes: FieldDefinition<BooleanFieldModel>;
    readonly description: FieldDefinition<StringFieldModel>;
    readonly scPoints: FieldDefinition<NumberFieldModel>;
    readonly sectionNumber: FieldDefinition<StringFieldModel>;
}

/** What a crash's person gives a ticket, read into the ticket's own terms, before it is written onto the copy the citation is on. */
interface IS438PrefillValues {
    readonly address?: string;
    /** The crash's charges the ticket's list holds, as the list words them, in order. */
    readonly charges: ReadonlyArray<IReportPrefillViolation>;
    readonly city?: string;
    readonly county?: IOptionValue;
    /** Undefined when the crash's can't be read, which leaves the stamp to be cleared. */
    readonly date?: string;
    readonly dateOfBirth?: string;
    readonly firstName?: string;
    readonly lastName?: string;
    readonly latitude?: string;
    readonly licenseClass?: IOptionValue;
    readonly licenseNumber?: string;
    readonly licenseState?: IOptionValue;
    readonly location?: string;
    readonly locationCity?: string;
    readonly longitude?: string;
    readonly make?: IOptionValue;
    readonly middleName?: string;
    /** Only an owner who is not the violator, as the ticket's owner boxes are for. */
    readonly owner?: IReportPrefillPerson;
    readonly plate?: string;
    readonly plateState?: IOptionValue;
    readonly race?: IOptionValue;
    readonly sex?: IOptionValue;
    readonly state?: IOptionValue;
    readonly time: string;
    readonly year?: number | null;
    readonly zipCode?: string;
}

/** The S438 model; a citation is on the front or the trial pages, the other copy holding none. */
export class S438FormModel extends CitationForm<IS438Data> implements IS438Form {
    public readonly name: string = CATALOG_IDENTITY.name;
    public readonly description: string = CATALOG_IDENTITY.description;
    public readonly version: string = CATALOG_IDENTITY.version;

    public readonly mapper: S438Mapper = new S438Mapper();
    public readonly violationListId: string = S438ViolationListId.violation;

    public readonly variants: ReadonlyArray<IFormVariant> = [
        { id: "court", isDefault: true, title: "Court", description: "The front page and notice page, returned to court." },
        { id: "trial", title: "Trial", description: "The trial page and notice page." }
    ];

    private schema: S438FormSchema = this.getSchema<S438FormSchema>();
    public readonly frontPage: PageDefinition<FrontPageModel> = this.schema.frontPage;
    public readonly trialPage: PageDefinition<TrialPageModel> = this.schema.trialPage;
    public readonly noticePage: PageDefinition<NoticePageModel> = this.schema.noticePage;

    /** Issuing closes only the charges, their locations and adding pages, as SC lets the officer correct the rest until court. */
    public readonly workflow: IWorkflow = citationWorkflow.with({
        id: "sc-citation",
        locks: {
            issued: form => form
                .lockPageSet(this.frontPage)
                .lockSection(this.schema.violationSection)
                .lockSection(this.schema.violationLocationSection)
                .lockPageSet(this.trialPage)
                .lockSection(this.schema.trialViolationSection)
                .lockSection(this.schema.trialViolationLocationSection)
        }
    });

    /** Starts as its default variant, a court citation; variants flagged wrongly throw here, on the form's first load. */
    public async initialize(): Promise<this> {
        const form = await super.initialize();
        return (await form.applyVariant(form.getDefaultVariant()!.id)).addRuleCollection(this.schema.ruleCollection);
    }

    /** Returns the citation started from what a crash handed it, on the copy it is on: the person as the violator, their licence, vehicle and owner, each charge the ticket's list holds, a page each and locked, and the crash's place, date and time. A coded answer or charge the ticket's lists don't hold is left blank. */
    public async applyPrefill(prefill: IReportPrefill, findOption: FindOption, findViolation: FindViolation): Promise<this> {
        const { incident, owner, person, vehicle } = prefill;
        const date = this.readDate(incident.date);
        const values: IS438PrefillValues = {
            address: person.address,
            // a charge the ticket's list doesn't hold, or can't tell, is left for the officer to pick
            charges: await this.findCharges(findViolation, prefill.violations),
            city: person.city,
            county: await this.findCode(findOption, S438ValueListId.county, incident.county),
            date,
            dateOfBirth: this.readDate(person.dateOfBirth),
            firstName: person.firstName,
            lastName: person.lastName,
            latitude: this.readCoordinate(incident.latitude),
            licenseClass: await this.findCode(findOption, S438ValueListId.licenseClass, person.licenseClass),
            licenseNumber: person.licenseNumber,
            licenseState: await this.findCode(findOption, ValueListId.state, person.licenseState),
            location: incident.location,
            locationCity: incident.city,
            longitude: this.readCoordinate(incident.longitude),
            make: await this.findCode(findOption, ValueListId.vehicleMake, vehicle?.make),
            middleName: person.middleName,
            // the owner boxes are for an owner who is not the violator
            owner: owner && !this.isSamePerson(owner, person) ? { ...owner, state: await this.findCode(findOption, ValueListId.state, owner.state), zipCode: this.readZip(owner.zipCode) } : undefined,
            plate: vehicle?.plate,
            plateState: await this.findCode(findOption, ValueListId.state, vehicle?.plateState),
            race: await this.findCode(findOption, S438ValueListId.race, person.race),
            sex: await this.findCode(findOption, S438ValueListId.gender, person.sex),
            state: await this.findCode(findOption, ValueListId.state, person.state),
            // a time the ticket can't read is left blank rather than keeping now
            time: incident.time && militaryTimePattern.test(incident.time) ? incident.time : "",
            year: vehicle?.year,
            zipCode: this.readZip(person.zipCode)
        };

        const data = this.getCitationType() === "trial" ? this.toTrialData(values) : this.toCourtData(values);
        // the link back travels in the data, as a saved citation's does
        const populated = (await this.populate({ data: { ...data, name: this.name, source: prefill.source, status: this.status, type: this.type, version: this.version } }))
            .lockCharges(values.charges.length);

        // the crash's date stays closed, as the stamp was; one the ticket can't read is cleared and opened for the officer
        return date ? populated : populated.clearDateOfViolation();
    }

    public applyVariant(id: string): Promise<this> {
        if (id !== "court" && id !== "trial") {
            return super.applyVariant(id);
        }

        return this.setCitationType(id);
    }

    public getVariant(): string {
        return this.getCitationType();
    }

    /** Which copy the citation is on, told by which pages it carries. */
    public getCitationType(): S438CitationType {
        return this.getFrontPageCollection().pages.length === 0 ? "trial" : "court";
    }

    /** Returns a form on the given copy only: the other copy's pages are dropped, and a copy it lacked is created and stamped. */
    public async setCitationType(type: S438CitationType): Promise<this> {
        const [keep, drop] = type === "trial" ? [this.trialPage, this.frontPage] : [this.frontPage, this.trialPage];
        let form = this.set(drop, this.get<PageCollection>(drop).clear());

        // initialize must be awaited, since it is what creates the page's sections
        if (form.get<PageCollection>(keep).pages.length === 0) {
            form = form.addPage(await keep.createPage().initialize(), keep);
            form = form.setDateOfViolation().setTimeOfViolation();
        }

        return form;
    }

    /** Retrieves the collection of front pages for the form. */
    public getFrontPageCollection(): PageCollection {
        return this.get<PageCollection>(this.frontPage);
    }

    /** Retrieves the collection of trial pages for the form, one per charge on a trial citation and none on a court one. */
    public getTrialPageCollection(): PageCollection {
        return this.get<PageCollection>(this.trialPage);
    }

    /** Retrieves the collection of notice pages for the form. */
    public getNoticePageCollection(): PageCollection {
        return this.get<PageCollection>(this.noticePage);
    }

    /** The first violation's ticket number on whichever copy it is on, which the report is known by; once the host has dealt one. Each further violation has its own. */
    public getReportNumber(): string | undefined {
        const footer = this.getCitationType() === "trial"
            ? this.getTrialPageCollection().getFirstPage<TrialPageModel>().getFooterSection()
            : this.getFrontPageCollection().getFirstPage<FrontPageModel>().getFooterSection();
        const value = footer.getTicketNumber().getValue();

        return String(value) || undefined;
    }

    /** What the citation's number is called, as its footers name it. */
    public getReportNumberTerm(): string {
        return "ticket number";
    }

    /** Returns a form with today's date stamped as the date of violation on whichever copy it is on, and that box closed to editing. */
    public setDateOfViolation(): this {
        const date = formatUsDate(new Date());

        return this.getCitationType() === "trial"
            ? this.setFirstPageValue(this.trialPage, this.schema.trialViolationSection, this.schema.trialViolationFields.trialViolationDateOfViolation, date, false)
            : this.setFirstPageValue(this.frontPage, this.schema.violationSection, this.schema.violationFields.violationDateOfViolation, date, false);
    }

    /** Returns the form unchanged; the citation does not record the date it was issued separately from the arrest date. */
    public setIssuedDate(): this {
        return this;
    }

    /** Returns the form unchanged; the citation does not record the time it was issued separately from the time of violation. */
    public setIssuedTime(): this {
        return this;
    }

    /** Returns the form unchanged; the host deals each violation's ticket number as its page is added. */
    public setTicketNumber(): this {
        return this;
    }

    /** Returns a form with the current time stamped as the time of violation on whichever copy it is on; unlike the date, the officer may correct it. */
    public setTimeOfViolation(): this {
        const time = formatMilitaryTime(new Date());

        return this.getCitationType() === "trial"
            ? this.setFirstPageValue(this.trialPage, this.schema.trialViolationSection, this.schema.trialViolationFields.trialViolationTimeOfViolation, time, true)
            : this.setFirstPageValue(this.frontPage, this.schema.violationSection, this.schema.violationFields.violationTimeOfViolation, time, true);
    }

    /** Returns a form with the date of violation blank and open on whichever copy it is on, for the officer to fill. */
    private clearDateOfViolation(): this {
        return this.getCitationType() === "trial"
            ? this.setFirstPageValue(this.trialPage, this.schema.trialViolationSection, this.schema.trialViolationFields.trialViolationDateOfViolation, "", true)
            : this.setFirstPageValue(this.frontPage, this.schema.violationSection, this.schema.violationFields.violationDateOfViolation, "", true);
    }

    /** Looks each of the crash's charges up in the ticket's violation list, in order; one the list doesn't hold, or can't tell, is left for the officer to pick. */
    private async findCharges(findViolation: FindViolation, violations: ReadonlyArray<IReportPrefillViolation> = []): Promise<Array<IReportPrefillViolation>> {
        const found = await Promise.all(violations.map(violation => findViolation(this.violationListId, violation)));
        return found.filter((violation): violation is IReportPrefillViolation => violation !== undefined);
    }

    /** Finds a coded answer in one of the ticket's lists; nothing for one not given or not held. */
    private async findCode(findOption: FindOption, listId: string, option?: IOptionValue): Promise<IOptionValue | undefined> {
        return option && (option.value || option.description) ? findOption(listId, option) : undefined;
    }

    /** Whether two people are the same by name, so the owner is not written as the violator's own owner. */
    private isSamePerson(one: IReportPrefillPerson, other: IReportPrefillPerson): boolean {
        const name = (person: IReportPrefillPerson): string => [person.firstName, person.lastName].map(part => part?.trim().toLowerCase() ?? "").join(" ");
        return name(one) === name(other);
    }

    /** Returns the charge with the boxes the list fills locked: section number, description, points and court appearance. */
    private lockCharge<TSection extends SectionModel & IS438ChargeFields>(section: TSection): TSection {
        return [section.sectionNumber, section.description, section.scPoints, section.courtAppearanceRequiredYes, section.courtAppearanceRequiredNo]
            .reduce<TSection>((locked, definition) => locked.set(definition, locked.get<FieldModel<TValueType>>(definition).setDisabled("form", true)), section);
    }

    /** Returns the form with its first `count` charges locked on whichever copy it is on, as a charge picked from the list is. */
    private lockCharges(count: number): this {
        return this.getCitationType() === "trial"
            ? this.mapPages<TrialPageModel>(this.trialPage, (page, index) => index < count ? page.set(page.violationSection, this.lockCharge(page.getViolationSection())) : page)
            : this.mapPages<FrontPageModel>(this.frontPage, (page, index) => index < count ? page.set(page.violationSection, this.lockCharge(page.getViolationSection())) : page);
    }

    /** A coordinate as the ticket's boxes hold it, two degrees and exactly five decimals; nothing for one it can't read. */
    private readCoordinate(value?: string): string | undefined {
        const degrees = Number(value);
        return value && Number.isFinite(degrees) ? degrees.toFixed(5) : undefined;
    }

    /** A date as the ticket holds it, `mm/dd/yyyy`, read from either order a form writes; nothing for one it can't read. */
    private readDate(value?: string): string | undefined {
        const date = value ? parseFormDate(value) : undefined;

        if (!date) {
            return undefined;
        }

        // parsed at UTC midnight, so read back in UTC, or the date moves back a day in US time zones
        const [year, month, day] = date.toISOString().slice(0, 10).split("-");
        return `${month}/${day}/${year}`;
    }

    /** A ZIP code as the ticket's box takes it, its first five digits. */
    private readZip(value?: string): string | undefined {
        return value?.replace(/\D/g, "").slice(0, 5) || undefined;
    }

    /** Returns a form with a field on the definition's first page set, threading the change back up through its page collection. */
    private setFirstPageValue<TSection extends SectionModel>(
        pageDefinition: PageDefinition,
        sectionDefinition: SectionDefinition<TSection>,
        definition: FieldDefinition<StringFieldModel>,
        value: string,
        isEnabled: boolean): this {
        const collection = this.get<PageCollection>(pageDefinition);
        const page = collection.getFirstPage<PageModel>();
        const section = page.get<TSection>(sectionDefinition);
        const field = section.get<StringFieldModel>(definition).setValue(value).setDisabled("form", !isEnabled);

        return this.set(pageDefinition, collection.replace(0, page.set(sectionDefinition, section.set(definition, field))));
    }

    /** A charge as a court citation writes it, with the crash's date and time, which each charge carries; only the date and time for none. */
    private toCourtCharge(values: IS438PrefillValues, charge?: IReportPrefillViolation): IS438ViolationData {
        return {
            violationCourtAppearanceRequiredNo: charge && charge.requiresCourtAppearance === false,
            violationCourtAppearanceRequiredYes: charge && charge.requiresCourtAppearance === true,
            violationDateOfViolation: values.date,
            violationDescription: charge?.description,
            violationScPoints: charge && (charge.points ?? null),
            violationSectionNumber: charge?.statute,
            violationTimeOfViolation: values.time
        };
    }

    /** The prefill as a court citation's data, on the front page's fields: the first charge flat, the rest a front page each. */
    private toCourtData(values: IS438PrefillValues): IS438Data {
        const { owner } = values;
        const [first, ...rest] = values.charges;

        return {
            ...this.toCourtCharge(values, first),
            additionalViolations: rest.map(charge => this.toCourtCharge(values, charge)),
            ownerCity: owner?.city,
            ownerFirstName: owner?.firstName,
            ownerLastName: owner?.lastName,
            ownerMiddleName: owner?.middleName,
            ownerState: owner?.state,
            ownerStreetAddress: owner?.address,
            ownerZipCode: owner?.zipCode,
            vehicleLicenseNumber: values.plate,
            vehicleLicenseState: values.plateState,
            vehicleMake: values.make,
            vehicleYear: values.year,
            violationLocation: values.location,
            violationLocationCity: values.locationCity,
            violationLocationCounty: values.county,
            violationLocationLatitude: values.latitude,
            violationLocationLongitude: values.longitude,
            violatorCity: values.city,
            violatorDateOfBirth: values.dateOfBirth,
            violatorDriverLicenseClass: values.licenseClass,
            violatorDriverLicenseNumber: values.licenseNumber,
            violatorDriverLicenseState: values.licenseState,
            violatorFirstName: values.firstName,
            violatorLastName: values.lastName,
            violatorMiddleName: values.middleName,
            violatorRace: values.race,
            violatorSex: values.sex,
            violatorState: values.state,
            violatorStreetAddress: values.address,
            violatorZipCode: values.zipCode
        };
    }

    /** A charge as a trial citation writes it, as `toCourtCharge` does for a court one. */
    private toTrialCharge(values: IS438PrefillValues, charge?: IReportPrefillViolation): IS438TrialViolationData {
        return {
            trialViolationCourtAppearanceRequiredNo: charge && charge.requiresCourtAppearance === false,
            trialViolationCourtAppearanceRequiredYes: charge && charge.requiresCourtAppearance === true,
            trialViolationDateOfViolation: values.date,
            trialViolationDescription: charge?.description,
            trialViolationScPoints: charge && (charge.points ?? null),
            trialViolationSectionNumber: charge?.statute,
            trialViolationTimeOfViolation: values.time
        };
    }

    /** The prefill as a trial citation's data, on the trial page's own fields: the first charge flat, the rest a trial page each. */
    private toTrialData(values: IS438PrefillValues): IS438Data {
        const { owner } = values;
        const [first, ...rest] = values.charges;

        return {
            ...this.toTrialCharge(values, first),
            additionalTrialViolations: rest.map(charge => this.toTrialCharge(values, charge)),
            trialOwnerCity: owner?.city,
            trialOwnerFirstName: owner?.firstName,
            trialOwnerLastName: owner?.lastName,
            trialOwnerMiddleName: owner?.middleName,
            trialOwnerState: owner?.state,
            trialOwnerStreetAddress: owner?.address,
            trialOwnerZipCode: owner?.zipCode,
            trialVehicleLicenseNumber: values.plate,
            trialVehicleLicenseState: values.plateState,
            trialVehicleMake: values.make,
            trialVehicleYear: values.year,
            trialViolationLocation: values.location,
            trialViolationLocationCity: values.locationCity,
            trialViolationLocationCounty: values.county,
            trialViolationLocationLatitude: values.latitude,
            trialViolationLocationLongitude: values.longitude,
            trialViolatorCity: values.city,
            trialViolatorDateOfBirth: values.dateOfBirth,
            trialViolatorDriverLicenseClass: values.licenseClass,
            trialViolatorDriverLicenseNumber: values.licenseNumber,
            trialViolatorDriverLicenseState: values.licenseState,
            trialViolatorFirstName: values.firstName,
            trialViolatorLastName: values.lastName,
            trialViolatorMiddleName: values.middleName,
            trialViolatorRace: values.race,
            trialViolatorSex: values.sex,
            trialViolatorState: values.state,
            trialViolatorStreetAddress: values.address,
            trialViolatorZipCode: values.zipCode
        };
    }
}
