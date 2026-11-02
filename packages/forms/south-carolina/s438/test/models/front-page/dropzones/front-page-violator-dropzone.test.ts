import { describe, expect, it } from "vitest";
import { FormModel, IImportablePerson, PageCollection } from "@forms/core";

import { FrontPageModel } from "../../../../src/models/front-page/front-page";
import { FrontPageViolatorDropzone } from "../../../../src/models/front-page/dropzones/front-page-violator-dropzone";
import { S438FormModel } from "../../../../src/models/s438-form";
import { S438FormSchema } from "../../../../src/models/s438-form-schema";
import { createForm } from "../../../fixtures/form";

const schema = FormModel.getSchema<S438FormSchema>(S438FormModel);

describe("FrontPageViolatorDropzone", () => {
    it("maps every dropped field onto its own violator section field", async () => {
        const form = await createForm();
        const page = form.get<PageCollection>(schema.frontPage).getFirstPage<FrontPageModel>();

        const data: IImportablePerson = {
            firstName: "James",
            middleName: "Robert",
            lastName: "Whitfield",
            address: "412 Meeting Street",
            city: "Charleston",
            state: "SC",
            zipCode: "29403"
        };

        const fields = page.getDropzone(FrontPageViolatorDropzone).onDrop(data).getFields();

        expect(fields.first_name?.getValue()).toBe("JAMES");
        expect(fields.middle_name?.getValue()).toBe("ROBERT");
        expect(fields.last_name?.getValue()).toBe("WHITFIELD");
        expect(fields.address?.getValue()).toBe("412 MEETING STREET");
        expect(fields.city?.getValue()).toBe("CHARLESTON");
        // held as the code until the service looks it up
        expect(fields.state?.getValue()).toEqual({ value: "SC", description: "" });
        expect(fields.zip_code?.getValue()).toBe("29403");
    });
});