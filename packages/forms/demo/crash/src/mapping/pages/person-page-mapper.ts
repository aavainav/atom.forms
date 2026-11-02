import { FieldMapper, FormValues } from "@forms/core";

import { PassengersSectionModel } from "../../models/person-page/passengers-section";
import { PersonPageModel } from "../../models/person-page/person-page";
import { IDemoCrashPassengerData, IDemoCrashPersonData } from "../demo-crash-data";

/** Maps a person page, its passenger rows included, to and from its person record. */
export class PersonPageMapper extends FieldMapper {
    public extract(page: PersonPageModel): IDemoCrashPersonData {
        const header = page.getPersonHeaderSection();
        const person = page.getPersonSection();
        const data: FormValues<IDemoCrashPersonData> = {};

        this.read(data, "personHeaderPersonId", header.getPersonId());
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

    public populate(page: PersonPageModel, data: IDemoCrashPersonData): PersonPageModel {
        const header = page.getPersonHeaderSection();
        const person = page.getPersonSection();

        let updatedHeader = this.write(header, header.personId, data, "personHeaderPersonId");
        updatedHeader = this.write(updatedHeader, header.personNumber, data, "personHeaderPersonNumber");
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
}
