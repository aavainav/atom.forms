import { IPersonDropzone, PersonDropzone } from "@forms/core";
import { OKParkingFormSchema } from "../../parking-form-schema";
import { DetailPageModel } from "../detail-page";
import { RegisteredOwnerSectionModel } from "../registered-owner-section";

export interface IDetailPageOwnerDropzone extends IPersonDropzone {
}

/** Owner data dropped onto the detail page; the state is left out, as it arrives as a name. */
export class DetailPageOwnerDropzone extends PersonDropzone implements IDetailPageOwnerDropzone {
    constructor(page: DetailPageModel, schema: OKParkingFormSchema) {
        super(
            page,
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection),
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection).getFirstName(),
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection).getMiddleName(),
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection).getLastName(),
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection).getAddress(),
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection).getCity(),
            undefined,
            page.get<RegisteredOwnerSectionModel>(schema.registeredOwnerSection).getZipCode()
        );
    }
}
