import { IPopulateData, FormMapper, FormValues, ReadOnlyFields } from "@forms/core";

import { DemoCitationFormModel } from "../models/demo-citation-form";
import { ChargeSectionModel } from "../models/citation-page/charge-section";
import { CitationPageModel } from "../models/citation-page/citation-page";
import { HeaderSectionModel } from "../models/citation-page/header-section";
import { OfficerSectionModel } from "../models/citation-page/officer-section";
import { VehicleSectionModel } from "../models/citation-page/vehicle-section";
import { ViolatorSectionModel } from "../models/citation-page/violator-section";
import { CourtSectionModel } from "../models/notice-page/court-section";
import { IDemoCitationChargeData, IDemoCitationData } from "./demo-citation-data";

/** Maps the demo citation to and from its data contract, each section's read above its write. */
export class DemoCitationMapper extends FormMapper<DemoCitationFormModel, IDemoCitationData> {
    /** Returns the form's current values as its data contract: the shared boxes from the first page, a charge per page. */
    public extract(form: DemoCitationFormModel): IDemoCitationData {
        const [first, ...rest] = form.getCitationPages();
        const data: FormValues<IDemoCitationData> = {};

        this.extractHeader(first.getHeaderSection(), data);
        this.extractViolator(first.getViolatorSection(), data);
        this.extractVehicle(first.getVehicleSection(), data);
        this.extractCharge(first.getChargeSection(), data);
        this.extractOfficer(first.getOfficerSection(), data);
        this.extractCourt(form.getNoticePage().getCourtSection(), data);

        if (rest.length > 0) {
            data.additionalCharges = rest.map(page => {
                const charge: FormValues<IDemoCitationChargeData> = {};
                this.extractCharge(page.getChargeSection(), charge);
                return charge;
            });
        }

        return data;
    }

    /** Returns a new form with the data applied. A field the data omits keeps its current value -- how the date and time the form stamps on itself survive a partial record. */
    public async populate(form: DemoCitationFormModel, { data, readOnlyFields }: IPopulateData<IDemoCitationData>): Promise<DemoCitationFormModel> {
        const updated = await this.populateCitationPages(form, data, readOnlyFields);
        const collection = updated.getNoticePageCollection();
        const notice = updated.getNoticePage();

        return updated.set(updated.noticePage, collection.replace(0, notice.set(notice.courtSection, this.populateCourt(notice.getCourtSection(), data, readOnlyFields))));
    }

    /** Applies the citation pages' data, adding a page per further charge and writing the shared sections onto each; a page beyond the data is left alone. */
    private async populateCitationPages(form: DemoCitationFormModel, data: IDemoCitationData, readOnlyFields?: ReadOnlyFields<IDemoCitationData>): Promise<DemoCitationFormModel> {
        const additional = data.additionalCharges ?? [];
        let result = form;

        // a mapper creates its pages itself, so it writes the shared sections onto every one rather than relying on the controller to copy them
        while (result.getCitationPageCollection().pages.length < additional.length + 1) {
            result = result.addPage(await result.citationPage.createPage(result).initialize(), result.citationPage);
        }

        let collection = result.getCitationPageCollection();

        collection.getPages<CitationPageModel>().forEach((page, index) => {
            let updated = page.set(page.headerSection, this.populateHeader(page.getHeaderSection(), data, readOnlyFields));
            updated = updated.set(updated.violatorSection, this.populateViolator(updated.getViolatorSection(), data, readOnlyFields));
            updated = updated.set(updated.vehicleSection, this.populateVehicle(updated.getVehicleSection(), data, readOnlyFields));
            updated = updated.set(updated.officerSection, this.populateOfficer(updated.getOfficerSection(), data, readOnlyFields));

            // the first charge is flat, the rest come from the array
            const charge = index === 0 ? data : additional[index - 1];
            if (charge) {
                updated = updated.set(updated.chargeSection, this.populateCharge(updated.getChargeSection(), charge));
            }

            collection = collection.replace(index, updated);
        });

        return result.set(result.citationPage, collection);
    }

    private extractCharge(section: ChargeSectionModel, data: FormValues<IDemoCitationChargeData>): void {
        this.read(data, "chargeDescription", section.getDescription());
        this.read(data, "chargeFine", section.getFine());
        this.read(data, "chargeLocation", section.getLocation());
        this.read(data, "chargeStatute", section.getStatute());
        this.read(data, "chargeViolationDate", section.getViolationDate());
        this.read(data, "chargeViolationTime", section.getViolationTime());
    }

    private populateCharge(section: ChargeSectionModel, data: IDemoCitationChargeData): ChargeSectionModel {
        let updated = this.write(section, section.description, data, "chargeDescription");
        updated = this.write(updated, section.fine, data, "chargeFine");
        updated = this.write(updated, section.location, data, "chargeLocation");
        updated = this.write(updated, section.statute, data, "chargeStatute");
        updated = this.write(updated, section.violationDate, data, "chargeViolationDate");

        return this.write(updated, section.violationTime, data, "chargeViolationTime");
    }

    private extractCourt(section: CourtSectionModel, data: FormValues<IDemoCitationData>): void {
        this.read(data, "courtDate", section.getCourtDate());
        this.read(data, "courtName", section.getCourtName());
        this.read(data, "courtTime", section.getCourtTime());
    }

    private populateCourt(section: CourtSectionModel, data: IDemoCitationData, readOnlyFields?: ReadOnlyFields<IDemoCitationData>): CourtSectionModel {
        let updated = this.write(section, section.courtDate, data, "courtDate", readOnlyFields);
        updated = this.write(updated, section.courtName, data, "courtName", readOnlyFields);

        return this.write(updated, section.courtTime, data, "courtTime", readOnlyFields);
    }

    private extractHeader(section: HeaderSectionModel, data: FormValues<IDemoCitationData>): void {
        this.read(data, "headerCitationNumber", section.getCitationNumber());
    }

    private populateHeader(section: HeaderSectionModel, data: IDemoCitationData, readOnlyFields?: ReadOnlyFields<IDemoCitationData>): HeaderSectionModel {
        return this.write(section, section.citationNumber, data, "headerCitationNumber", readOnlyFields);
    }

    private extractOfficer(section: OfficerSectionModel, data: FormValues<IDemoCitationData>): void {
        this.read(data, "officerBadgeNumber", section.getBadgeNumber());
        this.read(data, "officerName", section.getOfficerName());
    }

    private populateOfficer(section: OfficerSectionModel, data: IDemoCitationData, readOnlyFields?: ReadOnlyFields<IDemoCitationData>): OfficerSectionModel {
        const updated = this.write(section, section.badgeNumber, data, "officerBadgeNumber", readOnlyFields);

        return this.write(updated, section.officerName, data, "officerName", readOnlyFields);
    }

    private extractVehicle(section: VehicleSectionModel, data: FormValues<IDemoCitationData>): void {
        this.read(data, "vehicleMake", section.getMake());
        this.read(data, "vehicleModel", section.getModel());
        this.read(data, "vehiclePlate", section.getPlate());
        this.read(data, "vehiclePlateState", section.getPlateState());
        this.read(data, "vehicleYear", section.getYear());
    }

    private populateVehicle(section: VehicleSectionModel, data: IDemoCitationData, readOnlyFields?: ReadOnlyFields<IDemoCitationData>): VehicleSectionModel {
        let updated = this.write(section, section.make, data, "vehicleMake", readOnlyFields);
        updated = this.write(updated, section.model, data, "vehicleModel", readOnlyFields);
        updated = this.write(updated, section.plate, data, "vehiclePlate", readOnlyFields);
        updated = this.write(updated, section.plateState, data, "vehiclePlateState", readOnlyFields);

        return this.write(updated, section.year, data, "vehicleYear", readOnlyFields);
    }

    private extractViolator(section: ViolatorSectionModel, data: FormValues<IDemoCitationData>): void {
        this.read(data, "violatorAddress", section.getAddress());
        this.read(data, "violatorCity", section.getCity());
        this.read(data, "violatorDateOfBirth", section.getDateOfBirth());
        this.read(data, "violatorFirstName", section.getFirstName());
        this.read(data, "violatorLastName", section.getLastName());
        this.read(data, "violatorSex", section.getSex());
        this.read(data, "violatorState", section.getState());
        this.read(data, "violatorZipCode", section.getZipCode());
    }

    private populateViolator(section: ViolatorSectionModel, data: IDemoCitationData, readOnlyFields?: ReadOnlyFields<IDemoCitationData>): ViolatorSectionModel {
        let updated = this.write(section, section.address, data, "violatorAddress", readOnlyFields);
        updated = this.write(updated, section.city, data, "violatorCity", readOnlyFields);
        updated = this.write(updated, section.dateOfBirth, data, "violatorDateOfBirth", readOnlyFields);
        updated = this.write(updated, section.firstName, data, "violatorFirstName", readOnlyFields);
        updated = this.write(updated, section.lastName, data, "violatorLastName", readOnlyFields);
        updated = this.write(updated, section.sex, data, "violatorSex", readOnlyFields);
        updated = this.write(updated, section.state, data, "violatorState", readOnlyFields);

        return this.write(updated, section.zipCode, data, "violatorZipCode", readOnlyFields);
    }
}
