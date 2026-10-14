import { IPopulateData, FormMapper, FormValues, PageCollection, PageDefinition, PageModel, ReadOnlyFields } from "@forms/core";

import { DemoCrashFormModel } from "../models/demo-crash-form";
import { CollisionPageModel } from "../models/collision-page/collision-page";
import { NarrativePageModel } from "../models/narrative-page/narrative-page";
import { PassengersSectionModel } from "../models/person-page/passengers-section";
import { PersonPageModel } from "../models/person-page/person-page";
import { UnitPageModel } from "../models/unit-page/unit-page";
import { IDemoCrashData, IDemoCrashPassengerData, IDemoCrashPersonData, IDemoCrashUnitData } from "./demo-crash-data";

/** Maps the demo crash report to and from its data contract, each page's read above its write. */
export class DemoCrashMapper extends FormMapper<DemoCrashFormModel, IDemoCrashData> {
    /** Returns the report's current values as its data contract. */
    public extract(form: DemoCrashFormModel): IDemoCrashData {
        const data: FormValues<IDemoCrashData> = {};

        this.extractCollisionPage(form.getCollisionPage(), data);
        this.extractNarrativePage(form.getNarrativePage(), data);

        data.persons = form.getPersonPages().map(page => this.extractPersonPage(page));
        data.units = form.getUnitPages().map(page => this.extractUnitPage(page));

        return data;
    }

    /** Returns a new form with the data applied, adding person and unit pages as needed; a page beyond the data is left alone. */
    public async populate(form: DemoCrashFormModel, { data, readOnlyFields }: IPopulateData<IDemoCrashData>): Promise<DemoCrashFormModel> {
        let updated = this.populateCollisionPage(form, data, readOnlyFields);
        updated = this.populateNarrativePage(updated, data, readOnlyFields);

        // a mapper creates its pages itself, so the pairs a record lists are added here rather than through the controller
        updated = await this.addPages(updated, updated.personPage, data.persons?.length ?? 0);
        updated = await this.addPages(updated, updated.unitPage, data.units?.length ?? 0);

        updated = updated.set(updated.personPage, this.populatePages(updated.getPersonPageCollection(), data.persons ?? [], (page: PersonPageModel, record) => this.populatePersonPage(page, record)));

        return updated.set(updated.unitPage, this.populatePages(updated.getUnitPageCollection(), data.units ?? [], (page: UnitPageModel, record) => this.populateUnitPage(page, record)));
    }

    /** Returns a form carrying at least `count` pages for the given definition, creating and initializing any that are missing. */
    private async addPages(form: DemoCrashFormModel, pageDefinition: PageDefinition, count: number): Promise<DemoCrashFormModel> {
        let updated = form;

        // initialize must be awaited, since it is what creates the page's sections and stamps a unit's id
        while (updated.get<PageCollection>(pageDefinition).pages.length < count) {
            updated = updated.addPage(await pageDefinition.createPage(updated).initialize(), pageDefinition);
        }

        return updated;
    }

    /** Applies each record to the page at its position. */
    private populatePages<TPage extends PageModel, TRecord>(collection: PageCollection, records: ReadonlyArray<TRecord>, populate: (page: TPage, record: TRecord) => TPage): PageCollection {
        return records.reduce((result, record, index) => result.replace(index, populate(result.pages[index] as TPage, record)), collection);
    }

    private extractCollisionPage(page: CollisionPageModel, data: FormValues<IDemoCrashData>): void {
        const collision = page.getCollisionSection();
        const conditions = page.getConditionsSection();
        const officer = page.getOfficerSection();

        this.read(data, "headerReportNumber", page.getHeaderSection().getReportNumber());
        this.read(data, "collisionCity", collision.getCity());
        this.read(data, "collisionDate", collision.getDate());
        this.read(data, "collisionLocation", collision.getLocation());
        this.read(data, "collisionTime", collision.getTime());
        this.read(data, "conditionsLight", conditions.getLight());
        this.read(data, "conditionsWeather", conditions.getWeather());
        this.read(data, "officerBadgeNumber", officer.getBadgeNumber());
        this.read(data, "officerName", officer.getOfficerName());
    }

    private populateCollisionPage(form: DemoCrashFormModel, data: IDemoCrashData, readOnlyFields?: ReadOnlyFields<IDemoCrashData>): DemoCrashFormModel {
        const collection = form.getCollisionPageCollection();
        const page = collection.getFirstPage<CollisionPageModel>();
        const header = page.getHeaderSection();
        const collision = page.getCollisionSection();
        const conditions = page.getConditionsSection();
        const officer = page.getOfficerSection();

        let updatedCollision = this.write(collision, collision.city, data, "collisionCity", readOnlyFields);
        updatedCollision = this.write(updatedCollision, collision.date, data, "collisionDate", readOnlyFields);
        updatedCollision = this.write(updatedCollision, collision.location, data, "collisionLocation", readOnlyFields);
        updatedCollision = this.write(updatedCollision, collision.time, data, "collisionTime", readOnlyFields);

        const updatedConditions = this.write(this.write(conditions, conditions.light, data, "conditionsLight", readOnlyFields), conditions.weather, data, "conditionsWeather", readOnlyFields);
        const updatedOfficer = this.write(this.write(officer, officer.badgeNumber, data, "officerBadgeNumber", readOnlyFields), officer.officerName, data, "officerName", readOnlyFields);

        const updated = page
            .set(page.headerSection, this.write(header, header.reportNumber, data, "headerReportNumber", readOnlyFields))
            .set(page.collisionSection, updatedCollision)
            .set(page.conditionsSection, updatedConditions)
            .set(page.officerSection, updatedOfficer);

        return form.set(form.collisionPage, collection.replace(0, updated));
    }

    private extractNarrativePage(page: NarrativePageModel, data: FormValues<IDemoCrashData>): void {
        this.read(data, "diagramContent", page.getDiagramSection().getContent());
        this.read(data, "narrativeText", page.getNarrativeSection().getText());
    }

    private populateNarrativePage(form: DemoCrashFormModel, data: IDemoCrashData, readOnlyFields?: ReadOnlyFields<IDemoCrashData>): DemoCrashFormModel {
        const collection = form.getNarrativePageCollection();
        const page = collection.getFirstPage<NarrativePageModel>();
        const diagram = page.getDiagramSection();
        const narrative = page.getNarrativeSection();

        const updated = page
            .set(page.diagramSection, this.write(diagram, diagram.content, data, "diagramContent", readOnlyFields))
            .set(page.narrativeSection, this.write(narrative, narrative.text, data, "narrativeText", readOnlyFields));

        return form.set(form.narrativePage, collection.replace(0, updated));
    }

    private extractPersonPage(page: PersonPageModel): IDemoCrashPersonData {
        const header = page.getPersonHeaderSection();
        const person = page.getPersonSection();
        const data: FormValues<IDemoCrashPersonData> = {};

        this.read(data, "personHeaderPersonNumber", header.getPersonNumber());
        this.read(data, "personHeaderUnitId", header.getUnitId());
        this.read(data, "personHeaderUnitNumber", header.getUnitNumber());
        this.read(data, "personAddress", person.getAddress());
        this.read(data, "personCity", person.getCity());
        this.read(data, "personDateOfBirth", person.getDateOfBirth());
        this.read(data, "personFirstName", person.getFirstName());
        this.read(data, "personInjuryStatus", person.getInjuryStatus());
        this.read(data, "personLastName", person.getLastName());
        this.read(data, "personState", person.getState());
        this.read(data, "personZipCode", person.getZipCode());
        data.passengers = page.getPassengersSection().getSections<PassengersSectionModel>().map(row => this.extractPassenger(row));

        return data;
    }

    private populatePersonPage(page: PersonPageModel, data: IDemoCrashPersonData): PersonPageModel {
        const header = page.getPersonHeaderSection();
        const person = page.getPersonSection();

        let updatedHeader = this.write(header, header.personNumber, data, "personHeaderPersonNumber");
        updatedHeader = this.write(updatedHeader, header.unitId, data, "personHeaderUnitId");
        updatedHeader = this.write(updatedHeader, header.unitNumber, data, "personHeaderUnitNumber");

        let updatedPerson = this.write(person, person.address, data, "personAddress");
        updatedPerson = this.write(updatedPerson, person.city, data, "personCity");
        updatedPerson = this.write(updatedPerson, person.dateOfBirth, data, "personDateOfBirth");
        updatedPerson = this.write(updatedPerson, person.firstName, data, "personFirstName");
        updatedPerson = this.write(updatedPerson, person.injuryStatus, data, "personInjuryStatus");
        updatedPerson = this.write(updatedPerson, person.lastName, data, "personLastName");
        updatedPerson = this.write(updatedPerson, person.state, data, "personState");
        updatedPerson = this.write(updatedPerson, person.zipCode, data, "personZipCode");

        const passengers = (data.passengers ?? []).reduce(
            (rows, record, index) => index < rows.getSections().length ? rows.replace(index, this.populatePassenger(rows.getSections<PassengersSectionModel>()[index], record)) : rows,
            page.getPassengersSection());

        return page
            .set(page.personHeaderSection, updatedHeader)
            .set(page.personSection, updatedPerson)
            .set(page.passengersSection, passengers);
    }

    private extractPassenger(row: PassengersSectionModel): IDemoCrashPassengerData {
        const data: FormValues<IDemoCrashPassengerData> = {};

        this.read(data, "dateOfBirth", row.getDateOfBirth());
        this.read(data, "firstName", row.getFirstName());
        this.read(data, "injuryStatus", row.getInjuryStatus());
        this.read(data, "lastName", row.getLastName());
        this.read(data, "personNumber", row.getPersonNumber());
        this.read(data, "seatingPosition", row.getSeatingPosition());
        this.read(data, "unitNumber", row.getUnitNumber());

        return data;
    }

    private populatePassenger(row: PassengersSectionModel, data: IDemoCrashPassengerData): PassengersSectionModel {
        let updated = this.write(row, row.dateOfBirth, data, "dateOfBirth");
        updated = this.write(updated, row.firstName, data, "firstName");
        updated = this.write(updated, row.injuryStatus, data, "injuryStatus");
        updated = this.write(updated, row.lastName, data, "lastName");
        updated = this.write(updated, row.personNumber, data, "personNumber");
        updated = this.write(updated, row.seatingPosition, data, "seatingPosition");

        return this.write(updated, row.unitNumber, data, "unitNumber");
    }

    private extractUnitPage(page: UnitPageModel): IDemoCrashUnitData {
        const header = page.getUnitHeaderSection();
        const vehicle = page.getVehicleSection();
        const data: FormValues<IDemoCrashUnitData> = {};

        this.read(data, "unitHeaderUnitId", header.getUnitId());
        this.read(data, "unitHeaderUnitNumber", header.getUnitNumber());
        this.read(data, "vehicleMake", vehicle.getMake());
        this.read(data, "vehicleModel", vehicle.getModel());
        this.read(data, "vehiclePlate", vehicle.getPlate());
        this.read(data, "vehiclePlateState", vehicle.getPlateState());
        this.read(data, "vehicleYear", vehicle.getYear());

        return data;
    }

    private populateUnitPage(page: UnitPageModel, data: IDemoCrashUnitData): UnitPageModel {
        const header = page.getUnitHeaderSection();
        const vehicle = page.getVehicleSection();

        const updatedHeader = this.write(this.write(header, header.unitId, data, "unitHeaderUnitId"), header.unitNumber, data, "unitHeaderUnitNumber");

        let updatedVehicle = this.write(vehicle, vehicle.make, data, "vehicleMake");
        updatedVehicle = this.write(updatedVehicle, vehicle.model, data, "vehicleModel");
        updatedVehicle = this.write(updatedVehicle, vehicle.plate, data, "vehiclePlate");
        updatedVehicle = this.write(updatedVehicle, vehicle.plateState, data, "vehiclePlateState");
        updatedVehicle = this.write(updatedVehicle, vehicle.year, data, "vehicleYear");

        return page.set(page.unitHeaderSection, updatedHeader).set(page.vehicleSection, updatedVehicle);
    }
}
