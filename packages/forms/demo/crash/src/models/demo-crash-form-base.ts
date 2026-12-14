import {
    crashWorkflow,
    formatIsoDate,
    formatMilitaryTime,
    ICrash,
    IForm,
    IPageLink,
    IPrefillCandidate,
    IPrintCopy,
    IReportPrefill,
    IReportPrefillVehicle,
    IReportPrefillViolation,
    IWorkflow,
    AnySectionDefinition,
    CrashForm,
    FieldDefinition,
    NumberFieldModel,
    PageCollection,
    PageDefinition,
    PageModel,
    SectionCollection,
    SectionModel,
    StringFieldModel
} from "@forms/core";

import { CATALOG_IDENTITY } from "../module";
import { demoCrashValueLists } from "../value-lists";
import { DemoCrashFormSchema } from "./demo-crash-schema";
import { CollisionPageModel } from "./collision-page/collision-page";
import { NarrativePageModel } from "./narrative-page/narrative-page";
import { PersonPageModel } from "./person-page/person-page";
import { UnitPageModel } from "./unit-page/unit-page";
import { ViolationsSectionModel } from "./unit-page/violations-section";

export interface IDemoCrashForm extends IForm {
}

export interface IDemoCrashFormModel extends IDemoCrashForm {
    readonly collisionPage: PageDefinition<CollisionPageModel>;
    readonly narrativePage: PageDefinition<NarrativePageModel>;
    readonly personPage: PageDefinition<PersonPageModel>;
    readonly unitPage: PageDefinition<UnitPageModel>;
}

/** Every edition of the demo crash report: the collision, a person page and a unit page for each vehicle, linked in pairs and numbered by the form, and the narrative; an edition adds its version, mapper and migrations. */
export abstract class DemoCrashFormBase<TData extends object> extends CrashForm<TData> implements IDemoCrashFormModel {
    public readonly name: string = CATALOG_IDENTITY.name;
    public readonly description: string = CATALOG_IDENTITY.description;

    public readonly valueListIds: ReadonlyArray<string> = demoCrashValueLists.map(definition => definition.id);
    public readonly workflow: IWorkflow = crashWorkflow;

    private schema: DemoCrashFormSchema = this.getSchema<DemoCrashFormSchema>();

    public readonly collisionPage: PageDefinition<CollisionPageModel> = this.schema.collisionPage;
    public readonly personPage: PageDefinition<PersonPageModel> = this.schema.personPage;
    public readonly unitPage: PageDefinition<UnitPageModel> = this.schema.unitPage;
    public readonly narrativePage: PageDefinition<NarrativePageModel> = this.schema.narrativePage;

    public readonly pageLinks: ReadonlyArray<IPageLink> = [this.schema.personUnitLink];
    // only the crash report: a public copy needs an edition whose boxes say what they hold
    public readonly printCopies: ReadonlyArray<IPrintCopy> = [this.getReportCopy()];

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form
            .linkFirstPerson()
            .setDateOfCrash()
            .setTimeOfCrash()
            .setCrashNumber()
            .addBehaviorCollection(this.schema.behaviorCollection)
            .addRuleCollection(this.schema.ruleCollection)
            .numberPages();
    }

    /** The common crash summary, as the MMUCC export reads it; the demo fills what it holds and leaves the rest blank. */
    public getCrashData(): ICrash {
        const page = this.getCollisionPage();
        const collision = page.getCollisionSection();
        const conditions = page.getConditionsSection();

        return {
            id: this.id ?? "",
            name: this.name,
            version: this.version,
            type: this.type,
            agencyOri: "",
            agencyName: "",
            crashDate: this.text(collision.getDate()),
            crashTime: this.text(collision.getTime()),
            locationStreet: this.text(collision.getLocation()),
            locationCity: this.text(collision.getCity()),
            locationState: "",
            locationZip: "",
            lightCondition: conditions.getLight().getValue().description,
            weatherCondition: conditions.getWeather().getValue().description,
            workZoneRelated: false,
            units: this.getUnitPages().map(unit => {
                const vehicle = unit.getVehicleSection();
                const unitNumber = this.text(unit.getUnitHeaderSection().getUnitNumber());
                const person = this.getPersonPages().find(candidate => this.text(candidate.getPersonHeaderSection().getUnitNumber()) === unitNumber)?.getPersonSection();

                return {
                    unitId: unitNumber,
                    unitType: "",
                    driverFirstName: person ? this.text(person.getFirstName()) : "",
                    driverLastName: person ? this.text(person.getLastName()) : "",
                    driverDateOfBirth: person && this.text(person.getDateOfBirth()),
                    vehicleMake: vehicle.getMake().getValue().description,
                    vehicleModel: vehicle.getModel().getValue().description,
                    vehicleYear: this.count(vehicle.getYear()),
                    passengers: []
                };
            }),
            witnesses: []
        };
    }

    /** Retrieves the single collision page of the report. */
    public getCollisionPage(): CollisionPageModel {
        return this.getCollisionPageCollection().getFirstPage<CollisionPageModel>();
    }

    /** Retrieves the collection of collision pages, which holds one. */
    public getCollisionPageCollection(): PageCollection {
        return this.get<PageCollection>(this.collisionPage);
    }

    /** Retrieves the single narrative page of the report. */
    public getNarrativePage(): NarrativePageModel {
        return this.getNarrativePageCollection().getFirstPage<NarrativePageModel>();
    }

    /** Retrieves the collection of narrative pages, which holds one. */
    public getNarrativePageCollection(): PageCollection {
        return this.get<PageCollection>(this.narrativePage);
    }

    /** Retrieves the collection of person pages, one per person involved. */
    public getPersonPageCollection(): PageCollection {
        return this.get<PageCollection>(this.personPage);
    }

    /** Retrieves every person page, in order. */
    public getPersonPages(): Array<PersonPageModel> {
        return this.getPersonPageCollection().getPages<PersonPageModel>();
    }

    /** The person, their unit's vehicle and the collision, with the report and the person it came from; none for a person the report does not hold. */
    public getPrefill(pageId: string): IReportPrefill | undefined {
        const page = this.getPersonPages().find(candidate => candidate.getPersonHeaderSection().getPersonId().getValue() === pageId);

        if (!page || !this.id) {
            return undefined;
        }

        const person = page.getPersonSection();
        const collision = this.getCollisionPage().getCollisionSection();
        const unit = this.getLinkedPages(this.schema.personUnitLink, page).find(linked => linked instanceof UnitPageModel);

        return {
            source: { identity: { name: this.name, version: this.version }, id: this.id, pageId, reportNumber: this.getReportNumber() },
            person: {
                address: this.text(person.getAddress()),
                city: this.text(person.getCity()),
                dateOfBirth: this.text(person.getDateOfBirth()),
                firstName: this.text(person.getFirstName()),
                lastName: this.text(person.getLastName()),
                state: person.getState().getValue(),
                zipCode: this.text(person.getZipCode())
            },
            vehicle: unit instanceof UnitPageModel ? this.getPrefillVehicle(unit) : undefined,
            violations: unit instanceof UnitPageModel ? this.getPrefillViolations(unit) : undefined,
            incident: {
                city: this.text(collision.getCity()),
                date: this.text(collision.getDate()),
                location: this.text(collision.getLocation()),
                time: this.text(collision.getTime())
            }
        };
    }

    /** Every person page, named by number and name: the demo has drivers only, as its passengers are rows. */
    public getPrefillCandidates(): ReadonlyArray<IPrefillCandidate> {
        return this.getPersonPages().map(page => ({ formPageId: page.id!, pageId: page.getPersonHeaderSection().getPersonId().getValue(), title: this.describePerson(page) }));
    }

    /** Retrieves the collection of unit pages, one per unit involved. */
    public getUnitPageCollection(): PageCollection {
        return this.get<PageCollection>(this.unitPage);
    }

    /** Retrieves every unit page, in order. */
    public getUnitPages(): Array<UnitPageModel> {
        return this.getUnitPageCollection().getPages<UnitPageModel>();
    }

    /**
     * Numbers the people and units from where they sit: each person page takes the next person number, then its filled passenger rows do,
     * all in that page's unit; a unit takes its pair's place, and a unit linked to no one comes after the pairs.
     */
    public numberPages(): this {
        const units = this.getUnitPages();
        const unitNumbers = new Map<string, string>();
        let person = 0;

        const persons = this.getPersonPages().map(page => {
            const linked = this.getLinkedPages(this.schema.personUnitLink, page);
            const unit = units.find(candidate => linked.some(other => other.id === candidate.id));

            if (unit && !unitNumbers.has(unit.id!)) {
                unitNumbers.set(unit.id!, String(unitNumbers.size + 1));
            }

            const unitNumber = unit ? unitNumbers.get(unit.id!)! : "";
            const header = page.getPersonHeaderSection();
            const numbered = this.setSection(page, page.personHeaderSection, this.setText(this.setText(header, header.personNumber, String(++person)), header.unitNumber, unitNumber));

            return this.setSection(numbered, numbered.passengersSection, this.numberRows(numbered.getPassengersSection(), row => {
                person++;
                return this.setText(this.setText(row, row.personNumber, String(person)), row.unitNumber, unitNumber);
            }));
        });

        units.filter(unit => !unitNumbers.has(unit.id!)).forEach(unit => unitNumbers.set(unit.id!, String(unitNumbers.size + 1)));

        const numberedUnits = units.map(unit => {
            const header = unit.getUnitHeaderSection();
            return this.setSection(unit, unit.unitHeaderSection, this.setText(header, header.unitNumber, unitNumbers.get(unit.id!)!));
        });

        return this.replacePages(this.personPage, persons).replacePages(this.unitPage, numberedUnits);
    }

    /** The report number in the collision page's header, once the host has dealt it. */
    public getReportNumber(): string | undefined {
        return this.text(this.getCollisionPage().getHeaderSection().getReportNumber()) || undefined;
    }

    /** What the report's number is called. */
    public getReportNumberTerm(): string {
        return "crash report number";
    }

    /** Returns the form unchanged, since the host deals the report number. */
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

    /** The person's vehicle as this edition's vehicle section holds it. */
    protected abstract getPrefillVehicle(unit: UnitPageModel): IReportPrefillVehicle;

    /** Reads a number field as the single value it holds; no box on the report is a list, so a list is something written from outside, and its first value stands. */
    protected count(field: NumberFieldModel): number | null {
        const value = field.getValue();
        return Array.isArray(value) ? (value[0] ?? null) : value;
    }

    /** Every page, each person beside their unit, as filed with the state. */
    protected getReportCopy(): IPrintCopy {
        return {
            id: "report",
            name: "Crash report",
            description: "Every page, each person beside their unit, filed with the state.",
            layout: "top-down",
            pages: [this.collisionPage.name, this.personPage.name, this.unitPage.name, this.narrativePage.name]
        };
    }

    /** Reads a text field as the single value it holds; a list, written from outside, is joined rather than dropped. */
    protected text(field: StringFieldModel): string {
        const value = field.getValue();
        return Array.isArray(value) ? value.join(", ") : value;
    }

    /** "Person 1: DANA WHITFIELD", or "Person 1" for someone not yet named. */
    private describePerson(page: PersonPageModel): string {
        const person = page.getPersonSection();
        const name = [this.text(person.getFirstName()), this.text(person.getLastName())].filter(Boolean).join(" ");
        const title = `Person ${this.text(page.getPersonHeaderSection().getPersonNumber())}`;

        return name ? `${title}: ${name}` : title;
    }

    /** The person's unit's filled violation rows, in order; the demo's people are all drivers, so a unit's charges are its person's. */
    private getPrefillViolations(unit: UnitPageModel): Array<IReportPrefillViolation> {
        return unit.getViolationsSection().getSections<ViolationsSectionModel>()
            .filter(row => row.getIsFilled())
            .map(row => ({ description: this.text(row.getCharge()), statute: this.text(row.getStatute()) }));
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

    /** Sets a page's section, leaving the page as it was when it already holds that one. */
    private setSection<TPage extends PageModel, TValue>(page: TPage, definition: AnySectionDefinition, value: TValue): TPage {
        return page.get<TValue>(definition) === value ? page : page.set(definition, value);
    }

    /** Sets a text field, leaving the section as it was when it already holds the value. */
    private setText<TSection extends SectionModel>(section: TSection, fieldDefinition: FieldDefinition<StringFieldModel>, value: string): TSection {
        const field = section.get<StringFieldModel>(fieldDefinition);
        return field.getValue() === value ? section : section.set(fieldDefinition, field.setValue(value));
    }
}
