import { IPopulateData, FormMapper, FormValues, ReadOnlyFields } from "@forms/core";

import { DemoWarningFormModel } from "../models/demo-warning-form";
import { HeaderSectionModel } from "../models/warning-page/header-section";
import { OfficerSectionModel } from "../models/warning-page/officer-section";
import { PersonSectionModel } from "../models/warning-page/person-section";
import { ReasonSectionModel } from "../models/warning-page/reason-section";
import { StopSectionModel } from "../models/warning-page/stop-section";
import { VehicleSectionModel } from "../models/warning-page/vehicle-section";
import { IDemoWarningData } from "./demo-warning-data";

/** Maps the demo warning to and from its data contract, each section's read above its write. */
export class DemoWarningMapper extends FormMapper<DemoWarningFormModel, IDemoWarningData> {
    /** Returns the form's current values as its data contract. */
    public extract(form: DemoWarningFormModel): IDemoWarningData {
        const page = form.getWarningPage();
        const data: FormValues<IDemoWarningData> = {};

        this.extractHeader(page.getHeaderSection(), data);
        this.extractPerson(page.getPersonSection(), data);
        this.extractVehicle(page.getVehicleSection(), data);
        this.extractStop(page.getStopSection(), data);
        this.extractReason(page.getReasonSection(), data);
        this.extractOfficer(page.getOfficerSection(), data);

        return data;
    }

    /** Returns a new form with the data applied. A field the data omits keeps its current value. */
    public async populate(form: DemoWarningFormModel, { data, readOnlyFields }: IPopulateData<IDemoWarningData>): Promise<DemoWarningFormModel> {
        const collection = form.getWarningPageCollection();
        const page = form.getWarningPage();

        const updated = page
            .set(page.headerSection, this.populateHeader(page.getHeaderSection(), data))
            .set(page.personSection, this.populatePerson(page.getPersonSection(), data, readOnlyFields))
            .set(page.vehicleSection, this.populateVehicle(page.getVehicleSection(), data, readOnlyFields))
            .set(page.stopSection, this.populateStop(page.getStopSection(), data, readOnlyFields))
            .set(page.reasonSection, this.populateReason(page.getReasonSection(), data, readOnlyFields))
            .set(page.officerSection, this.populateOfficer(page.getOfficerSection(), data, readOnlyFields));

        return form.set(form.warningPage, collection.replace(0, updated));
    }

    private extractHeader(section: HeaderSectionModel, data: FormValues<IDemoWarningData>): void {
        this.read(data, "headerWarningNumber", section.getWarningNumber());
    }

    private populateHeader(section: HeaderSectionModel, data: IDemoWarningData): HeaderSectionModel {
        return this.write(section, section.warningNumber, data, "headerWarningNumber");
    }

    private extractOfficer(section: OfficerSectionModel, data: FormValues<IDemoWarningData>): void {
        this.read(data, "officerBadgeNumber", section.getBadgeNumber());
        this.read(data, "officerIssuedDate", section.getIssuedDate());
        this.read(data, "officerIssuedTime", section.getIssuedTime());
        this.read(data, "officerName", section.getOfficerName());
    }

    private populateOfficer(section: OfficerSectionModel, data: IDemoWarningData, readOnlyFields?: ReadOnlyFields<IDemoWarningData>): OfficerSectionModel {
        let updated = this.write(section, section.badgeNumber, data, "officerBadgeNumber", readOnlyFields);
        updated = this.write(updated, section.issuedDate, data, "officerIssuedDate");
        updated = this.write(updated, section.issuedTime, data, "officerIssuedTime");

        return this.write(updated, section.officerName, data, "officerName", readOnlyFields);
    }

    private extractPerson(section: PersonSectionModel, data: FormValues<IDemoWarningData>): void {
        this.read(data, "personAddress", section.getAddress());
        this.read(data, "personCity", section.getCity());
        this.read(data, "personDateOfBirth", section.getDateOfBirth());
        this.read(data, "personFirstName", section.getFirstName());
        this.read(data, "personLastName", section.getLastName());
        this.read(data, "personSex", section.getSex());
        this.read(data, "personState", section.getState());
        this.read(data, "personZipCode", section.getZipCode());
    }

    private populatePerson(section: PersonSectionModel, data: IDemoWarningData, readOnlyFields?: ReadOnlyFields<IDemoWarningData>): PersonSectionModel {
        let updated = this.write(section, section.address, data, "personAddress", readOnlyFields);
        updated = this.write(updated, section.city, data, "personCity", readOnlyFields);
        updated = this.write(updated, section.dateOfBirth, data, "personDateOfBirth", readOnlyFields);
        updated = this.write(updated, section.firstName, data, "personFirstName", readOnlyFields);
        updated = this.write(updated, section.lastName, data, "personLastName", readOnlyFields);
        updated = this.write(updated, section.sex, data, "personSex", readOnlyFields);
        updated = this.write(updated, section.state, data, "personState", readOnlyFields);

        return this.write(updated, section.zipCode, data, "personZipCode", readOnlyFields);
    }

    private extractReason(section: ReasonSectionModel, data: FormValues<IDemoWarningData>): void {
        this.read(data, "reasonEquipment", section.getEquipment());
        this.read(data, "reasonLaneUse", section.getLaneUse());
        this.read(data, "reasonOther", section.getOther());
        this.read(data, "reasonOtherSpecify", section.getOtherSpecify());
        this.read(data, "reasonSeatBelt", section.getSeatBelt());
        this.read(data, "reasonSpeeding", section.getSpeeding());
    }

    private populateReason(section: ReasonSectionModel, data: IDemoWarningData, readOnlyFields?: ReadOnlyFields<IDemoWarningData>): ReasonSectionModel {
        let updated = this.write(section, section.equipment, data, "reasonEquipment", readOnlyFields);
        updated = this.write(updated, section.laneUse, data, "reasonLaneUse", readOnlyFields);
        updated = this.write(updated, section.other, data, "reasonOther", readOnlyFields);
        updated = this.write(updated, section.otherSpecify, data, "reasonOtherSpecify", readOnlyFields);
        updated = this.write(updated, section.seatBelt, data, "reasonSeatBelt", readOnlyFields);

        return this.write(updated, section.speeding, data, "reasonSpeeding", readOnlyFields);
    }

    private extractStop(section: StopSectionModel, data: FormValues<IDemoWarningData>): void {
        this.read(data, "stopDate", section.getDate());
        this.read(data, "stopLocation", section.getLocation());
        this.read(data, "stopTime", section.getTime());
    }

    private populateStop(section: StopSectionModel, data: IDemoWarningData, readOnlyFields?: ReadOnlyFields<IDemoWarningData>): StopSectionModel {
        let updated = this.write(section, section.date, data, "stopDate", readOnlyFields);
        updated = this.write(updated, section.location, data, "stopLocation", readOnlyFields);

        return this.write(updated, section.time, data, "stopTime", readOnlyFields);
    }

    private extractVehicle(section: VehicleSectionModel, data: FormValues<IDemoWarningData>): void {
        this.read(data, "vehicleMake", section.getMake());
        this.read(data, "vehicleModel", section.getModel());
        this.read(data, "vehiclePlate", section.getPlate());
        this.read(data, "vehiclePlateState", section.getPlateState());
        this.read(data, "vehicleYear", section.getYear());
    }

    private populateVehicle(section: VehicleSectionModel, data: IDemoWarningData, readOnlyFields?: ReadOnlyFields<IDemoWarningData>): VehicleSectionModel {
        let updated = this.write(section, section.make, data, "vehicleMake", readOnlyFields);
        updated = this.write(updated, section.model, data, "vehicleModel", readOnlyFields);
        updated = this.write(updated, section.plate, data, "vehiclePlate", readOnlyFields);
        updated = this.write(updated, section.plateState, data, "vehiclePlateState", readOnlyFields);

        return this.write(updated, section.year, data, "vehicleYear", readOnlyFields);
    }
}
