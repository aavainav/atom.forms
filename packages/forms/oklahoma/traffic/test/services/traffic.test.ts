import { beforeEach, describe, expect, it } from "vitest";
import { ControllerManager, FormModel, PageCollection } from "@forms/core";
import { IViolation } from "@forms/feature-violations";

import { ComplaintPageModel } from "../../src/models/complaint-page/complaint-page";
import { ComplaintPageVehicleDropzone } from "../../src/models/complaint-page/dropzones/complaint-page-vehicle-dropzone";
import { OKTrafficFormModel } from "../../src/models/traffic-form";
import { OKTrafficFormSchema } from "../../src/models/traffic-form-schema";
import { createForm } from "../fixtures/form";
import { createOKTrafficService } from "../fixtures/service";

const schema = FormModel.getSchema<OKTrafficFormSchema>(OKTrafficFormModel);

describe("OKTrafficService", () => {
    const service = createOKTrafficService();
    let controllers: ControllerManager;

    beforeEach(async () => {
        controllers = new ControllerManager();
        controllers.loadForm(await createForm());
    });

    function getComplaintPage(): ComplaintPageModel {
        return controllers.getFormController().form.get<PageCollection>(schema.complaintPage).getFirstPage<ComplaintPageModel>();
    }

    describe("applyViolations", () => {
        /** Guards that the form model's constructor is wired, which `getSchema` is keyed by. */
        it("resolves the schema and writes the chosen violation onto the form's first page", async () => {
            const violation: IViolation = { id: "speeding", code: "11-11-101", description: "Speeding", statute: "11-11-101" };

            await service.applyViolations(controllers, [violation], OKTrafficFormModel);

            const section = getComplaintPage().getViolationSection();
            expect(section.getMunicipalCode().getValue()).toBe("11-11-101");
            expect(section.getOffenseCode().getValue()).toBe("11-11-101");
        });

        it("does nothing when there are no violations to apply", async () => {
            await expect(service.applyViolations(controllers, [], OKTrafficFormModel)).resolves.toBeUndefined();
        });

        it("adds a page for each violation beyond the first, writing each onto its own page", async () => {
            const first: IViolation = { id: "speeding", code: "11-11-101", description: "Speeding", statute: "11-11-101" };
            const second: IViolation = { id: "reckless-driving", code: "11-11-102", description: "Reckless driving", statute: "11-11-102" };
            const third: IViolation = { id: "following-too-closely", code: "11-11-103", description: "Following too closely", statute: "11-11-103" };

            await service.applyViolations(controllers, [first, second, third], OKTrafficFormModel);

            const pages = controllers.getFormController().form.get<PageCollection>(schema.complaintPage).getPages<ComplaintPageModel>();

            expect(pages).toHaveLength(3);
            expect(pages[0].getViolationSection().getMunicipalCode().getValue()).toBe("11-11-101");
            expect(pages[1].getViolationSection().getMunicipalCode().getValue()).toBe("11-11-102");
            expect(pages[2].getViolationSection().getMunicipalCode().getValue()).toBe("11-11-103");
        });

        it("adds to the citation on a later call rather than overwriting the violation already on it", async () => {
            const first: IViolation = { id: "speeding", code: "11-11-101", description: "Speeding", statute: "11-11-101" };
            const second: IViolation = { id: "reckless-driving", code: "11-11-102", description: "Reckless driving", statute: "11-11-102" };

            await service.applyViolations(controllers, [first], OKTrafficFormModel);
            await service.applyViolations(controllers, [second], OKTrafficFormModel);

            const pages = controllers.getFormController().form.get<PageCollection>(schema.complaintPage).getPages<ComplaintPageModel>();

            expect(pages).toHaveLength(2);
            expect(pages[0].getViolationSection().getMunicipalCode().getValue()).toBe("11-11-101");
            expect(pages[1].getViolationSection().getMunicipalCode().getValue()).toBe("11-11-102");
        });
    });

    describe("getAppliedViolations", () => {
        it("resolves the schema without throwing", () => {
            expect(() => service.getAppliedViolations(controllers, [], OKTrafficFormModel)).not.toThrow();
        });

        it("narrows to the violations already carried on the form", async () => {
            const applied: IViolation = { id: "speeding", code: "11-11-101", description: "Speeding", statute: "11-11-101" };
            const notApplied: IViolation = { id: "reckless-driving", code: "11-11-102", description: "Reckless driving", statute: "11-11-102" };

            await service.applyViolations(controllers, [applied], OKTrafficFormModel);

            expect(service.getAppliedViolations(controllers, [applied, notApplied], OKTrafficFormModel)).toEqual([applied]);
        });
    });

    describe("resolveVehicleDropzone", () => {
        /** The dropzone stores the name as an option value; reading a plain string once blanked every dropped make and model. */
        it("resolves the dropped make and model to their stored codes", async () => {
            const dropzone = getComplaintPage().getDropzone(ComplaintPageVehicleDropzone)
                .onDrop({ make: "TOYOTA", model: "CAMRY", year: 2021 });

            const resolved = await service.resolveVehicleDropzone(dropzone);

            expect(resolved.getFields().make?.getValue()).toEqual({ value: "TOYT", description: "TOYOTA" });
            expect(resolved.getFields().model?.getValue()).toEqual({ value: "CAM", description: "CAMRY", parentValue: "TOYT" });
        });

        it("clears make and model when the dropped name isn't found in either list", async () => {
            const dropzone = getComplaintPage().getDropzone(ComplaintPageVehicleDropzone)
                .onDrop({ make: "NOT A REAL MAKE", model: "NOT A REAL MODEL", year: 2021 });

            const resolved = await service.resolveVehicleDropzone(dropzone);

            expect(resolved.getFields().make?.getValue()).toEqual({ value: "", description: "" });
            expect(resolved.getFields().model?.getValue()).toEqual({ value: "", description: "" });
        });
    });
});
