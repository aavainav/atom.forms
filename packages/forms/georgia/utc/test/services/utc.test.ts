import { beforeEach, describe, expect, it } from "vitest";
import { ControllerManager, FormModel, PageCollection } from "@forms/core";
import { IViolation } from "@forms/feature-violations";

import { CitationPageModel } from "../../src/models/citation-page/citation-page";
import { CitationPageVehicleDropzone } from "../../src/models/citation-page/dropzones/citation-page-vehicle-dropzone";
import { GAUTCFormModel } from "../../src/models/utc-form";
import { GAUTCFormSchema } from "../../src/models/utc-form-schema";
import { createForm } from "../fixtures/form";
import { createGAUTCService } from "../fixtures/service";

const schema = FormModel.getSchema<GAUTCFormSchema>(GAUTCFormModel);

describe("GAUTCService", () => {
    const service = createGAUTCService();
    let controllers: ControllerManager;

    beforeEach(async () => {
        controllers = new ControllerManager();
        controllers.loadForm(await createForm());
    });

    function getCitationPage(): CitationPageModel {
        return controllers.getFormController().form.get<PageCollection>(schema.citationPage).getFirstPage<CitationPageModel>();
    }

    describe("applyViolations", () => {
        /** Guards that the form model's constructor is wired, which `getSchema` is keyed by. */
        it("resolves the schema and writes the chosen violation onto the form's first page", async () => {
            const violation: IViolation = { id: "speeding", code: "40-6-181", description: "Speeding", statute: "40-6-181" };

            await service.applyViolations(controllers, [violation], GAUTCFormModel);

            const section = getCitationPage().getOffenseSection();
            expect(section.getCodeSection().getValue()).toBe("40-6-181");
            expect(section.getDescription().getValue()).toBe("SPEEDING");
        });

        it("does nothing when there are no violations to apply", async () => {
            await expect(service.applyViolations(controllers, [], GAUTCFormModel)).resolves.toBeUndefined();
        });

        it("adds a page for each violation beyond the first, writing each onto its own page", async () => {
            const first: IViolation = { id: "speeding", code: "40-6-181", description: "Speeding", statute: "40-6-181" };
            const second: IViolation = { id: "dui", code: "40-6-391", description: "DUI", statute: "40-6-391" };
            const third: IViolation = { id: "following-too-closely", code: "40-6-48", description: "Following too closely", statute: "40-6-48" };

            await service.applyViolations(controllers, [first, second, third], GAUTCFormModel);

            const pages = controllers.getFormController().form.get<PageCollection>(schema.citationPage).getPages<CitationPageModel>();

            expect(pages).toHaveLength(3);
            expect(pages[0].getOffenseSection().getCodeSection().getValue()).toBe("40-6-181");
            expect(pages[1].getOffenseSection().getCodeSection().getValue()).toBe("40-6-391");
            expect(pages[2].getOffenseSection().getCodeSection().getValue()).toBe("40-6-48");
        });

        it("adds to the citation on a later call rather than overwriting the violation already on it", async () => {
            const first: IViolation = { id: "speeding", code: "40-6-181", description: "Speeding", statute: "40-6-181" };
            const second: IViolation = { id: "dui", code: "40-6-391", description: "DUI", statute: "40-6-391" };

            await service.applyViolations(controllers, [first], GAUTCFormModel);
            await service.applyViolations(controllers, [second], GAUTCFormModel);

            const pages = controllers.getFormController().form.get<PageCollection>(schema.citationPage).getPages<CitationPageModel>();

            expect(pages).toHaveLength(2);
            expect(pages[0].getOffenseSection().getCodeSection().getValue()).toBe("40-6-181");
            expect(pages[1].getOffenseSection().getCodeSection().getValue()).toBe("40-6-391");
        });
    });

    describe("getAppliedViolations", () => {
        it("resolves the schema without throwing", () => {
            expect(() => service.getAppliedViolations(controllers, [], GAUTCFormModel)).not.toThrow();
        });

        it("narrows to the violations already carried on the form", async () => {
            const applied: IViolation = { id: "speeding", code: "40-6-181", description: "Speeding", statute: "40-6-181" };
            const notApplied: IViolation = { id: "dui", code: "40-6-391", description: "DUI", statute: "40-6-391" };

            await service.applyViolations(controllers, [applied], GAUTCFormModel);

            expect(service.getAppliedViolations(controllers, [applied, notApplied], GAUTCFormModel)).toEqual([applied]);
        });
    });

    describe("resolveVehicleDropzone", () => {
        /** The dropzone stores the name as an option value; reading a plain string once blanked every dropped make and model. */
        it("resolves the dropped make and model to their stored codes", async () => {
            const dropzone = getCitationPage().getDropzone(CitationPageVehicleDropzone)
                .onDrop({ make: "TOYOTA", model: "CAMRY", year: 2021 });

            const resolved = await service.resolveVehicleDropzone(dropzone);

            expect(resolved.getFields().make?.getValue()).toEqual({ value: "TOYT", description: "TOYOTA" });
            expect(resolved.getFields().model?.getValue()).toEqual({ value: "CAM", description: "CAMRY", parentValue: "TOYT" });
        });

        it("clears make and model when the dropped name isn't found in either list", async () => {
            const dropzone = getCitationPage().getDropzone(CitationPageVehicleDropzone)
                .onDrop({ make: "NOT A REAL MAKE", model: "NOT A REAL MODEL", year: 2021 });

            const resolved = await service.resolveVehicleDropzone(dropzone);

            expect(resolved.getFields().make?.getValue()).toEqual({ value: "", description: "" });
            expect(resolved.getFields().model?.getValue()).toEqual({ value: "", description: "" });
        });
    });
});
