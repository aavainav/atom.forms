import {
    crashWorkflow,
    formatIsoDate,
    formatMilitaryTime,
    ICrash,
    IForm,
    IPageLink,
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

import { CATALOG_IDENTITY } from "../module";
import { demoCrashValueLists } from "../value-lists";
import { DemoCrashFormSchema } from "./demo-crash-schema";
import { CollisionPageModel } from "./collision-page/collision-page";
import { NarrativePageModel } from "./narrative-page/narrative-page";
import { PersonPageModel } from "./person-page/person-page";
import { UnitPageModel } from "./unit-page/unit-page";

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

    public async initialize(): Promise<this> {
        const form = await super.initialize();

        return form
            .linkFirstPerson()
            .setDateOfCrash()
            .setTimeOfCrash()
            .setCrashNumber()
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

    /** Returns a form carrying at least `count` pages of the definition, creating and initializing any that are missing. */
    public async ensurePageCount(pageDefinition: PageDefinition, count: number): Promise<this> {
        let form = this;

        // initialize must be awaited, since it is what creates the page's sections and stamps a unit's id
        while (form.get<PageCollection>(pageDefinition).pages.length < count) {
            form = form.addPage(await pageDefinition.createPage().initialize(), pageDefinition);
        }

        return form;
    }

    /** Returns a form with each page of the definition replaced by what `map` makes of it, only where one changed. */
    public mapPages<TPage extends PageModel>(pageDefinition: PageDefinition, map: (page: TPage, index: number) => TPage): this {
        return this.replacePages(pageDefinition, this.get<PageCollection>(pageDefinition).getPages<TPage>().map(map));
    }

    /** The report number in the collision page's header, once the state has assigned it. */
    public getReportNumber(): string | undefined {
        return this.text(this.getCollisionPage().getHeaderSection().getReportNumber()) || undefined;
    }

    /** Returns the form unchanged, since the state assigns the report number. */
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

    /** Puts the pages back, only where one changed, so a form already numbered stays itself. */
    private replacePages(pageDefinition: PageDefinition, pages: ReadonlyArray<PageModel>): this {
        const collection = this.get<PageCollection>(pageDefinition);
        const replaced = pages.reduce((result, page, index) => page === result.pages[index] ? result : result.replace(index, page), collection);

        return replaced === collection ? this : this.set(pageDefinition, replaced);
    }

    /** Returns a form with the given collision field set, threading the change back up through the page collection. */
    private setCollisionValue(definition: FieldDefinition<StringFieldModel>, value: string, isEnabled: boolean): this {
        const collection = this.getCollisionPageCollection();
        const page = collection.getFirstPage<CollisionPageModel>();
        const section = page.getCollisionSection();
        const field = section.get<StringFieldModel>(definition).setValue(value).setIsEnabled(isEnabled);

        return this.set(this.collisionPage, collection.replace(0, page.set(page.collisionSection, section.set(definition, field))));
    }

    /** Sets a page's section, leaving the page as it was when it already holds that one. */
    private setSection<TPage extends PageModel, TValue>(page: TPage, definition: SectionDefinition<SectionModel> | SectionCollectionDefinition<SectionModel>, value: TValue): TPage {
        return page.get<TValue>(definition) === value ? page : page.set(definition, value);
    }

    /** Reads a number field as the single value it holds; no box on the report is a list, so a list is something written from outside, and its first value stands. */
    private count(field: NumberFieldModel): number | null {
        const value = field.getValue();
        return Array.isArray(value) ? (value[0] ?? null) : value;
    }

    /** Reads a text field as the single value it holds; a list, written from outside, is joined rather than dropped. */
    private text(field: StringFieldModel): string {
        const value = field.getValue();
        return Array.isArray(value) ? value.join(", ") : value;
    }

    /** Sets a text field, leaving the section as it was when it already holds the value. */
    private setText<TSection extends SectionModel>(section: TSection, fieldDefinition: FieldDefinition<StringFieldModel>, value: string): TSection {
        const field = section.get<StringFieldModel>(fieldDefinition);
        return field.getValue() === value ? section : section.set(fieldDefinition, field.setValue(value));
    }
}
