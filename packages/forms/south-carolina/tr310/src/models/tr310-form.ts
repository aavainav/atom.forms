import {
    crashWorkflow,
    formatIsoDate,
    formatMilitaryTime,
    ICrash,
    IForm,
    IOptionValue,
    IPageLink,
    IPrefillCandidate,
    IReportPrefill,
    IReportPrefillPerson,
    IReportPrefillVehicle,
    IReportPrefillViolation,
    IWorkflow,
    CrashForm,
    FieldDefinition,
    NumberFieldModel,
    PageCollection,
    PageDefinition,
    PageModel,
    SectionCollection,
    SectionCollectionDefinition,
    SectionDefinition,
    SectionModel,
    StringFieldModel
} from "@forms/core";

import { TR310FormSchema } from "./tr310-form-schema";

import { CATALOG_IDENTITY } from "../module";
import { ITR310Data, TR310Mapper } from "../mapping";
import { tr310ValueLists } from "../value-lists";

import { CollisionPageModel } from "./collision-page/collision-page";
import { WitnessSectionModel } from "./collision-page/witness-section";
import { NarrativePageModel } from "./narrative-page/narrative-page";
import { PersonPageModel } from "./person-page/person-page";
import { UnitPageModel } from "./unit-page/unit-page";

export interface ITR310Form extends IForm {
}

export interface ITR310FormModel extends ITR310Form {
    readonly collisionPage: PageDefinition<CollisionPageModel>;
    readonly narrativePage: PageDefinition<NarrativePageModel>;
    readonly personPage: PageDefinition<PersonPageModel>;
    readonly unitPage: PageDefinition<UnitPageModel>;
}

/** The code the report uses for a yes answer on its yes/no/unknown boxes. */
const yes = "1";

/** The code `personHeaderPersonType` carries for a driver, matching `tr310-rules.ts`'s own constant. */
const driver = "1";

/** Reads a string field as the single value it holds. */
function text(field: StringFieldModel): string {
    const value = field.getValue();

    return Array.isArray(value) ? value.join(", ") : value;
}

/** Reads a number field as the single value it holds, for the same reason `text` does. */
function count(field: NumberFieldModel): number | null {
    const value = field.getValue();

    return Array.isArray(value) ? value[0] ?? null : value;
}

/** Represents the model for the South Carolina TR-310 traffic collision report. */
export class TR310FormModel extends CrashForm<ITR310Data> implements ITR310FormModel {
    public readonly name: string = CATALOG_IDENTITY.name;
    public readonly description: string = CATALOG_IDENTITY.description;
    public readonly version: string = CATALOG_IDENTITY.version;

    public readonly mapper: TR310Mapper = new TR310Mapper();
    public readonly valueListIds: ReadonlyArray<string> = tr310ValueLists.map(definition => definition.id);
    public readonly workflow: IWorkflow = crashWorkflow;

    private schema: TR310FormSchema = this.getSchema<TR310FormSchema>();

    public readonly collisionPage: PageDefinition<CollisionPageModel> = this.schema.collisionPage;
    public readonly personPage: PageDefinition<PersonPageModel> = this.schema.personPage;
    public readonly unitPage: PageDefinition<UnitPageModel> = this.schema.unitPage;
    public readonly narrativePage: PageDefinition<NarrativePageModel> = this.schema.narrativePage;
    public readonly pageLinks: ReadonlyArray<IPageLink> = [this.schema.personUnitLink];

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form
            .linkFirstPerson()
            .setDateOfCrash()
            .setTimeOfCrash()
            .setCrashNumber()
            .setVersion()
            .addRuleCollection(this.schema.ruleCollection)
            .numberPages();
    }

    /** Builds the common crash contract from the report. */
    public getCrashData(): ICrash {
        const page = this.getCollisionPage();
        const collision = page.getCollisionSection();
        const conditions = page.getConditionsSection();
        const coordinates = page.getCoordinatesSection();

        return {
            id: this.id ?? "",
            name: this.name,
            version: this.version,
            type: this.type,
            agencyOri: "",
            agencyName: "",
            crashDate: text(collision.getDate()),
            crashTime: text(collision.getTime()),
            locationStreet: text(page.getRouteSection().getRouteName()),
            locationCity: text(collision.getCityOrTown()),
            locationState: "SC",
            locationZip: "",
            intersectingStreet: text(page.getSecondIntersectionSection().getRouteName()),
            latitude: Number(text(coordinates.getLatitude())) || undefined,
            longitude: Number(text(coordinates.getLongitude())) || undefined,
            lightCondition: conditions.getLight().getValue().description,
            roadCondition: conditions.getRoadSurface().getValue().description,
            weatherCondition: conditions.getWeatherFirst().getValue().description,
            workZoneRelated: page.getWorkZoneSection().getRelated().getValue().value === yes,
            units: this.getUnitPages().map(unitPage => this.getUnitData(unitPage)),
            witnesses: this.getWitnessData()
        };
    }

    /** Retrieves the single collision page of the report. */
    public getCollisionPage(): CollisionPageModel {
        return this.getCollisionPageCollection().getFirstPage<CollisionPageModel>();
    }

    /** Retrieves the collection of collision pages for the form. */
    public getCollisionPageCollection(): PageCollection {
        return this.get<PageCollection>(this.collisionPage);
    }

    /** Retrieves the single narrative page of the report. */
    public getNarrativePage(): NarrativePageModel {
        return this.getNarrativePageCollection().getFirstPage<NarrativePageModel>();
    }

    /** Retrieves the collection of narrative pages for the form. */
    public getNarrativePageCollection(): PageCollection {
        return this.get<PageCollection>(this.narrativePage);
    }

    /** Retrieves the collection of person pages for the form. */
    public getPersonPageCollection(): PageCollection {
        return this.get<PageCollection>(this.personPage);
    }

    /** Retrieves the person pages of the report, one per person involved, in page order. */
    public getPersonPages(): Array<PersonPageModel> {
        return this.getPersonPageCollection().getPages<PersonPageModel>();
    }

    /** The person, their licence, their unit's vehicle and owner when they drove it, their unit's charges, and the collision. */
    public getPrefill(pageId: string): IReportPrefill | undefined {
        const page = this.getPersonPages().find(candidate => candidate.getPersonHeaderSection().getPersonId().getValue() === pageId);

        if (!page || !this.id) {
            return undefined;
        }

        const person = page.getPersonSection();
        const license = page.getDriverLicenseSection();
        const collisionPage = this.getCollisionPage();
        const collision = collisionPage.getCollisionSection();
        const coordinates = collisionPage.getCoordinatesSection();
        const unit = this.getLinkedPages(this.schema.personUnitLink, page).find(linked => linked instanceof UnitPageModel);
        // only a driver was in the unit's vehicle; a pedestrian's unit is themselves
        const driven = page
            .getPersonHeaderSection()
            .getPersonType()
            .getValue().value === driver && unit instanceof UnitPageModel ? unit : undefined;

        return {
            source: { identity: { name: this.name, version: this.version }, id: this.id, pageId, reportNumber: this.getReportNumber() },
            person: {
                address: text(person.getAddress()),
                city: text(person.getCity()),
                dateOfBirth: text(person.getDateOfBirth()),
                firstName: text(person.getFirstName()),
                lastName: text(person.getLastName()),
                licenseClass: this.toCode(text(license.getClass())),
                licenseNumber: text(license.getNumber()),
                licenseState: license.getState().getValue(),
                middleName: text(person.getMiddleName()),
                race: this.toCode(text(person.getRace())),
                sex: person.getSex().getValue(),
                state: person.getState().getValue(),
                zipCode: text(person.getZipCode())
            },
            ...(driven ? { owner: this.getPrefillOwner(driven), vehicle: this.getPrefillVehicle(driven) } : {}),
            // a person page is the unit's driver or a non-motorist who is the unit, so its charges are theirs; passengers are rows, never offered
            violations: unit instanceof UnitPageModel ? this.getPrefillViolations(unit) : undefined,
            incident: {
                city: text(collision.getCityOrTown()),
                county: collision.getCounty().getValue(),
                date: text(collision.getDate()),
                latitude: text(coordinates.getLatitude()),
                // the road it happened on, at the base intersection, as the report locates it
                location: [text(collisionPage.getRouteSection().getRouteName()), text(collisionPage.getBaseIntersectionSection().getRouteName())].filter(Boolean).join(" AT "),
                longitude: text(coordinates.getLongitude()),
                time: text(collision.getTime())
            }
        };
    }

    /** Every person page, by number and name, since anyone in a collision can be cited. */
    public getPrefillCandidates(): ReadonlyArray<IPrefillCandidate> {
        return this.getPersonPages().map(page => ({ formPageId: page.id!, pageId: page.getPersonHeaderSection().getPersonId().getValue(), title: this.describePerson(page) }));
    }

    /** The report's number, from its collision header. */
    public getReportNumber(): string | undefined {
        return text(this.getCollisionPage().getHeaderSection().getCrashReportNumber()) || undefined;
    }

    /** What the report's number is called, as SCDPS names it. */
    public getReportNumberTerm(): string {
        return "crash report number";
    }

    /** Retrieves the collection of unit pages for the form. */
    public getUnitPageCollection(): PageCollection {
        return this.get<PageCollection>(this.unitPage);
    }

    /** Retrieves the unit pages of the report, one per unit involved, in page order. */
    public getUnitPages(): Array<UnitPageModel> {
        return this.getUnitPageCollection().getPages<UnitPageModel>();
    }

    /**
     * Numbers the people and units from where they sit. Each person page takes the next person number, then its filled passenger rows do,
     * with the unit of that page's pair; a unit takes its pair's place, units linked to no one come after, and the additional passengers come last.
     * The collision header counts the pages and units, and every other header shows its crash report number.
     */
    public numberPages(): this {
        // the host deals the collision header's number once; every other page's header shows it
        const crashNumber = text(this.getCollisionPage().getHeaderSection().getCrashReportNumber());
        const units = this.getUnitPages();
        const unitNumbers = new Map<string, string>();
        let person = 0;

        // a pair's unit is numbered in person order, so the numbers rise along the woven tabs
        const persons = this.getPersonPages().map(page => {
            const linked = this.getLinkedPages(this.schema.personUnitLink, page);
            const unit = units.find(candidate => linked.some(other => other.id === candidate.id));

            if (unit && !unitNumbers.has(unit.id!)) {
                unitNumbers.set(unit.id!, String(unitNumbers.size + 1));
            }

            const unitNumber = unit ? unitNumbers.get(unit.id!)! : "";
            const header = page.getPersonHeaderSection();
            const numberedHeader = this.setText(this.setText(this.setText(header, header.personNumber, String(++person)), header.unitNumber, unitNumber), header.crashReportNumber, crashNumber);
            const numbered = this.setSection(page, page.personHeaderSection, numberedHeader);

            return this.setSection(numbered, numbered.passengersSection, this.numberRows(numbered.getPassengersSection(), row => {
                person++;
                return this.setText(this.setText(row, row.personNumber, String(person)), row.unitNumber, unitNumber);
            }));
        });

        units.filter(unit => !unitNumbers.has(unit.id!)).forEach(unit => unitNumbers.set(unit.id!, String(unitNumbers.size + 1)));

        const numberedUnits = units.map(unit => {
            const header = unit.getUnitHeaderSection();
            return this.setSection(unit, unit.unitHeaderSection, this.setText(this.setText(header, header.unitNumber, unitNumbers.get(unit.id!)!), header.crashReportNumber, crashNumber));
        });

        const narrative = this.getNarrativePage();
        const narrativeHeader = narrative.getNarrativeHeaderSection();
        const headedNarrative = this.setSection(narrative, narrative.narrativeHeaderSection, this.setText(narrativeHeader, narrativeHeader.crashReportNumber, crashNumber));

        // the overflow rows' unit can't be told from where they sit, so the officer types it
        const numberedNarrative = this.setSection(headedNarrative, headedNarrative.additionalPassengersSection, this.numberRows(headedNarrative.getAdditionalPassengersSection(), row => {
            person++;
            return this.setText(row, row.personNumber, String(person));
        }));

        // the collision page is always the first page; it counts every page, and the units
        const collision = this.getCollisionPage();
        const header = collision.getHeaderSection();
        const counted = this.setNumber(this.setText(this.setText(header, header.pageNumber, "1"), header.pageCount, String(this.getPages().length)), header.unitCount, numberedUnits.length);

        return this.replacePages(this.collisionPage, [this.setSection(collision, collision.headerSection, counted)])
            .replacePages(this.personPage, persons)
            .replacePages(this.unitPage, numberedUnits)
            .replacePages(this.narrativePage, [numberedNarrative]);
    }

    /** Returns the form unchanged, since the state assigns the crash number. */
    public setCrashNumber(): this {
        return this;
    }

    /** Returns a form with today's date stamped on the collision, and that box closed to editing. */
    public setDateOfCrash(): this {
        return this.setCollisionValue(this.schema.collisionFields.collisionDate, formatIsoDate(new Date()), false);
    }

    /** Returns a form with the current time stamped on the collision; unlike the date, the officer may correct it. */
    public setTimeOfCrash(): this {
        return this.setCollisionValue(this.schema.collisionFields.collisionTime, formatMilitaryTime(new Date()), true);
    }

    /** Returns a form at version 1, locked, as every new report starts; a saved record brings its own, which the host raises once it is exported to the state. */
    public setVersion(): this {
        const collection = this.getCollisionPageCollection();
        const page = collection.getFirstPage<CollisionPageModel>();
        const header = page.getHeaderSection();
        const versioned = header.set(header.version, header.getVersion().setValue("1").setDisabled("form", true));

        return this.set(this.collisionPage, collection.replace(0, page.set(page.headerSection, versioned)));
    }

    /** How the Report for a person panel names a person: their number, and their name once they have one. */
    private describePerson(page: PersonPageModel): string {
        const person = page.getPersonSection();
        const name = [text(person.getFirstName()), text(person.getLastName())].filter(Boolean).join(" ");
        const title = `Person ${text(page.getPersonHeaderSection().getPersonNumber())}`;

        return name ? `${title}: ${name}` : title;
    }

    /** The unit's owner, as a citation's owner boxes take them. */
    private getPrefillOwner(unit: UnitPageModel): IReportPrefillPerson {
        const owner = unit.getOwnerSection();

        return {
            address: text(owner.getAddress()),
            city: text(owner.getCity()),
            firstName: text(owner.getFirstName()),
            lastName: text(owner.getLastName()),
            middleName: text(owner.getMiddleName()),
            state: owner.getState().getValue(),
            zipCode: text(owner.getZipCode())
        };
    }

    /** The unit's vehicle, as a citation's vehicle boxes take it. */
    private getPrefillVehicle(unit: UnitPageModel): IReportPrefillVehicle {
        const vehicle = unit.getVehicleSection();

        return {
            make: vehicle.getMake().getValue(),
            model: vehicle.getModel().getValue(),
            plate: text(vehicle.getPlateNumber()),
            plateState: vehicle.getState().getValue(),
            vin: text(vehicle.getIdentificationNumber()),
            year: count(vehicle.getYear())
        };
    }

    /** The unit's violation rows with anything written, in order. */
    private getPrefillViolations(unit: UnitPageModel): Array<IReportPrefillViolation> {
        const section = unit.getViolationsSection();

        return [
            { description: text(section.getOneCharge()), statute: text(section.getOneStatuteNumber()) },
            { description: text(section.getTwoCharge()), statute: text(section.getTwoStatuteNumber()) }
        ].filter(violation => violation.description || violation.statute);
    }

    /** Builds the common contract's unit from a unit page, taking the driver from the person page recording that unit. */
    private getUnitData(page: UnitPageModel): ICrash["units"][number] {
        const vehicle = page.getVehicleSection();
        const owner = page.getOwnerSection();
        const unitNumber = text(page.getUnitHeaderSection().getUnitNumber());

        const driverSection = this.getPersonPages()
            .find(person => {
                const header = person.getPersonHeaderSection();
                return text(header.getUnitNumber()) === unitNumber && header.getPersonType().getValue().value === driver;
            })
            ?.getPersonSection();

        return {
            unitId: unitNumber,
            unitType: page.getUnitTypeSection().getUnit().getValue().description,
            driverFirstName: driverSection ? text(driverSection.getFirstName()) : "",
            driverLastName: driverSection ? text(driverSection.getLastName()) : "",
            driverMiddleName: driverSection && text(driverSection.getMiddleName()),
            driverDateOfBirth: driverSection && text(driverSection.getDateOfBirth()),
            driverGender: driverSection?.getSex().getValue().description,
            ownerFirstName: text(owner.getFirstName()),
            ownerLastName: text(owner.getLastName()),
            ownerMiddleName: text(owner.getMiddleName()),
            ownerStreet: text(owner.getAddress()),
            ownerCity: text(owner.getCity()),
            ownerState: owner.getState().getValue().value,
            ownerZip: text(owner.getZipCode()),
            vehicleMake: vehicle.getMake().getValue().description,
            vehicleModel: vehicle.getModel().getValue().description,
            vehicleYear: count(vehicle.getYear()),
            // passengers are recorded per person page, not per unit
            passengers: []
        };
    }

    /** Builds the common contract's witnesses from the three rows the collision page carries, skipping the unfilled ones. */
    private getWitnessData(): ICrash["witnesses"] {
        return this.getCollisionPage().getWitnessSection().getSections<WitnessSectionModel>()
            .map((witness, index) => ({
                witnessId: String(index + 1),
                firstName: text(witness.getFirstName()),
                lastName: text(witness.getLastName()),
                middleName: text(witness.getMiddleInitial())
            }))
            .filter(entry => entry.firstName || entry.lastName);
    }

    /** Returns a form whose first person is linked to its first unit, as a new report opens with one of each. */
    private linkFirstPerson(): this {
        const unitId = this.getUnitPages()[0].getUnitHeaderSection().getUnitId().getValue();
        const collection = this.getPersonPageCollection();
        const page = collection.getFirstPage<PersonPageModel>();
        const header = page.getPersonHeaderSection();

        return this.set(this.personPage, collection.replace(0, page.set(page.personHeaderSection, header.set(header.unitId, header.getUnitId().setValue(unitId)))));
    }

    /** Numbers each filled row with `number`, and clears the numbers from an empty one. */
    private numberRows<TRow extends SectionModel>(rows: SectionCollection<TRow>, number: (row: TRow) => TRow): SectionCollection<TRow> {
        return rows.getSections<TRow>().reduce((collection, row, index) => {
            const numbered = row.getIsFilled() ? number(row) : row.clearAutoNumbered();
            return numbered === row ? collection : collection.replace(index, numbered);
        }, rows);
    }

    /** Returns a form with the given collision field set, threading the change back up through the page collection. */
    private setCollisionValue(definition: FieldDefinition<StringFieldModel>, value: string, isEnabled: boolean): this {
        const collection = this.getCollisionPageCollection();
        const page = collection.getFirstPage<CollisionPageModel>();
        const section = page.getCollisionSection();
        const field = section.get<StringFieldModel>(definition).setValue(value).setDisabled("form", !isEnabled);

        return this.set(this.collisionPage, collection.replace(0, page.set(page.collisionSection, section.set(definition, field))));
    }

    /** Sets a number field, leaving the section as it was when it already holds the value. */
    private setNumber<TSection extends SectionModel>(section: TSection, fieldDefinition: FieldDefinition<NumberFieldModel>, value: number): TSection {
        const field = section.get<NumberFieldModel>(fieldDefinition);
        return field.getValue() === value ? section : section.set(fieldDefinition, field.setValue(value));
    }

    /** Sets a page's section, leaving the page as it was when it already holds that one. */
    private setSection<TPage extends PageModel, TValue>(page: TPage, definition: SectionDefinition<SectionModel> | SectionCollectionDefinition<SectionModel>, value: TValue): TPage {
        return page.get<TValue>(definition) === value ? page : page.set(definition, value);
    }

    /** Sets a text field, leaving the section as it was when it already holds the value. */
    private setText<TSection extends SectionModel>(section: TSection, fieldDefinition: FieldDefinition<StringFieldModel>, value: string): TSection {
        const field = section.get<StringFieldModel>(fieldDefinition);
        return field.getValue() === value ? section : section.set(fieldDefinition, field.setValue(value));
    }

    /** A code typed into a text box, as a coded answer a citation can look up; the report keeps race and licence class as text. */
    private toCode(value: string): IOptionValue | undefined {
        return value ? { value, description: "" } : undefined;
    }
}
